// Copyright (c) Microsoft Corporation. All rights reserved. Licensed under the MIT license.
// See LICENSE in the project root for license information.

import {
  type DocComment,
  DocDeclarationReference,
  DocLinkTag,
  DocMemberIdentifier,
  DocMemberReference,
  type DocNode,
  DocParagraph,
  type ParserContext,
  TSDocConfiguration,
  TSDocMessageId,
  TSDocParser
} from '../../index';
import { StringChecks } from '../StringChecks';
import { TokenCoverageChecker } from './TokenCoverageChecker';

function parseWithCoverage(buffer: string): ParserContext {
  const context: ParserContext = new TSDocParser().parseString(buffer);
  const gaps: string[] = new TokenCoverageChecker(context)
    .getGaps(context.docComment)
    .map((x) => x.toString());
  expect(gaps).toEqual([]);
  return context;
}

function getLinkTags(root: DocNode): DocLinkTag[] {
  const links: DocLinkTag[] = [];
  function visit(node: DocNode): void {
    if (node instanceof DocLinkTag) {
      links.push(node);
    }
    for (const child of node.getChildNodes()) {
      visit(child);
    }
  }
  visit(root);
  return links;
}

test('parses Unicode identifiers in @link and @inheritDoc references', () => {
  const context: ParserContext = parseWithCoverage(
    '/** {@link fooΔ} {@link Δ} {@link MyClass.café} {@link 变量.fooΔ} ' +
      '{@link $foo} {@link (fooΔ:function)} {@link my-pkg#fooΔ | see fooΔ} */'
  );
  expect(context.log.messages.map((m) => m.messageId)).toEqual([]);

  const links: DocLinkTag[] = getLinkTags(context.docComment.summarySection);
  const members: string[][] = links.map((link) =>
    link.codeDestination!.memberReferences.map((ref) => ref.memberIdentifier!.identifier)
  );
  expect(members).toEqual([
    ['fooΔ'],
    ['Δ'],
    ['MyClass', 'café'],
    ['变量', 'fooΔ'],
    ['$foo'],
    ['fooΔ'],
    ['fooΔ']
  ]);
  expect(links[0].codeDestination!.memberReferences[0].memberIdentifier!.hasQuotes).toEqual(false);
  expect(links[6].codeDestination!.packageName).toEqual('my-pkg');
  expect(links[6].linkText).toEqual('see fooΔ');

  const inheritCtx: ParserContext = parseWithCoverage('/** {@inheritDoc MyClass.fooΔ} */');
  expect(inheritCtx.log.messages.map((m) => m.messageId)).toEqual([]);
  expect(
    inheritCtx.docComment.inheritDocTag!.declarationReference!.memberReferences.map(
      (ref) => ref.memberIdentifier!.identifier
    )
  ).toEqual(['MyClass', 'fooΔ']);
});

test('parses Unicode identifiers in @param and @typeParam blocks', () => {
  const context: ParserContext = parseWithCoverage(
    '/**\n * @param fooΔ - a\n * @param Δx - b\n * @param café - c\n * @param 变量 - d\n * @typeParam TΔ - e\n */'
  );
  expect(context.log.messages.map((m) => m.messageId)).toEqual([]);
  expect(context.docComment.params.blocks.map((b) => b.parameterName)).toEqual([
    'fooΔ',
    'Δx',
    'café',
    '变量'
  ]);
  expect(context.docComment.typeParams.blocks.map((b) => b.parameterName)).toEqual(['TΔ']);
});

test('validates Unicode identifiers and rejects invalid tokens, tags, selectors, and reserved words', () => {
  const validIds: string[] = [
    'fooΔ',
    'Δ',
    'café',
    'e\u0301',
    'a\u200Cb',
    'a\u200Db',
    'foo\u203Fbar',
    'foo\u0660',
    '𐐀'
  ];
  for (const id of validIds) {
    expect(StringChecks.explainIfInvalidUnquotedIdentifier(id)).toBeUndefined();
    expect(DocMemberIdentifier.isValidIdentifier(id)).toEqual(true);
  }
  expect(StringChecks.explainIfInvalidUnquotedIdentifier('\u0660abc')).toEqual(
    'The identifier must not start with a number'
  );
  expect(StringChecks.explainIfInvalidUnquotedIdentifier('\u0301abc')).toEqual(
    'The identifier must start with a letter, "$", or "_"'
  );
  expect(StringChecks.explainIfInvalidUnquotedIdentifier('foo😀')).toEqual(
    'The identifier cannot non-word characters'
  );
  expect(DocMemberIdentifier.isValidIdentifier('type')).toEqual(false);

  const cases: Array<[string, TSDocMessageId[]]> = [
    ['/** {@link \u0660abc} */', [TSDocMessageId.ReferenceUnquotedIdentifier]],
    ['/** {@link \u0301abc} */', [TSDocMessageId.ReferenceUnquotedIdentifier]],
    ['/** {@link type} */', [TSDocMessageId.ReferenceUnquotedIdentifier]],
    ['/** {@link foo😀} */', [TSDocMessageId.LinkTagDestinationSyntax]],
    ['/** {@link fooΔ😀} */', [TSDocMessageId.LinkTagDestinationSyntax]],
    ['/** {@link foo—bar} */', [TSDocMessageId.LinkTagDestinationSyntax]],
    ['/** {@link foo 😀} */', [TSDocMessageId.LinkTagDestinationSyntax]],
    ['/** {@link 😀} */', [TSDocMessageId.MissingReference]],
    ['/** {@link Δ😀} */', [TSDocMessageId.MissingReference]],
    [
      '/** {@link (fooΔ:Δ)} */',
      [TSDocMessageId.ReferenceMissingLabel, TSDocMessageId.ReferenceSelectorSyntax]
    ],
    ['/** {@inheritDoc foo😀} */', [TSDocMessageId.InheritDocTagSyntax]],
    ['/** @fooΔ */', [TSDocMessageId.CharactersAfterBlockTag]],
    ['/** @param \u0660abc - desc */', [TSDocMessageId.ParamTagWithInvalidName]],
    ['/** @param \u0301abc - desc */', [TSDocMessageId.ParamTagWithInvalidName]],
    ['/** @param foo – desc */', [TSDocMessageId.ParamTagMissingHyphen]],
    ['/** @param foo—bar - desc */', [TSDocMessageId.ParamTagMissingHyphen]]
  ];
  for (const [input, expectedIds] of cases) {
    expect(parseWithCoverage(input).log.messages.map((m) => m.messageId)).toEqual(expectedIds);
  }
});

test('emits programmatic Unicode DocMemberIdentifier unquoted and invalid ones quoted', () => {
  const configuration: TSDocConfiguration = new TSDocConfiguration();
  const validId: DocMemberIdentifier = new DocMemberIdentifier({ configuration, identifier: 'fooΔ' });
  const invalidId: DocMemberIdentifier = new DocMemberIdentifier({ configuration, identifier: 'foo😀' });
  function makeLink(memberIdentifier: DocMemberIdentifier): DocLinkTag {
    return new DocLinkTag({
      configuration,
      tagName: '@link',
      codeDestination: new DocDeclarationReference({
        configuration,
        memberReferences: [new DocMemberReference({ configuration, hasDot: false, memberIdentifier })]
      })
    });
  }

  expect(validId.hasQuotes).toEqual(false);
  expect(invalidId.hasQuotes).toEqual(true);

  const comment: DocComment = new TSDocParser(configuration).parseString('/** */').docComment;
  comment.summarySection.appendNode(
    new DocParagraph({ configuration }, [makeLink(validId), makeLink(invalidId)])
  );
  const emitted: string = comment.emitAsTsdoc();
  expect(emitted).toContain('{@link fooΔ}');
  expect(emitted).toContain('{@link "foo😀"}');
});
