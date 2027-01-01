// Copyright (c) Microsoft Corporation. All rights reserved. Licensed under the MIT license.
// See LICENSE in the project root for license information.

import { TSDocConfiguration } from '../../configuration/TSDocConfiguration';
import { DocHtmlAttribute } from '../../nodes/DocHtmlAttribute';
import { DocHtmlStartTag } from '../../nodes/DocHtmlStartTag';
import { TSDocParser } from '../TSDocParser';
import { TestHelpers } from './TestHelpers';

test('boolean HTML attributes round-trip without an equals sign', () => {
  const parserContext: ReturnType<TSDocParser['parseString']> = new TSDocParser().parseString(
    '/**\n * <dialog open>\n * </dialog>\n */'
  );

  expect(parserContext.log.messages).toHaveLength(0);
  expect(parserContext.docComment.emitAsTsdoc()).toContain('<dialog open>');
});

test('reading a boolean attribute does not add an explicit value', () => {
  const attribute: DocHtmlAttribute = new DocHtmlAttribute({
    configuration: new TSDocConfiguration(),
    name: 'open'
  });
  expect(attribute.value).toBe('');
  expect(attribute.hasValue).toBe(false);
});

test('boolean HTML attributes followed by another attribute round-trip without extra spaces', () => {
  const input: string = '/**\n * <input disabled type="text">\n */';
  const parser: TSDocParser = new TSDocParser();

  const firstPass: ReturnType<TSDocParser['parseString']> = parser.parseString(input);
  expect(firstPass.log.messages).toHaveLength(0);
  const firstEmit: string = firstPass.docComment.emitAsTsdoc();
  expect(firstEmit).toContain('<input disabled type="text">');

  const secondPass: ReturnType<TSDocParser['parseString']> = parser.parseString(firstEmit);
  expect(secondPass.log.messages).toHaveLength(0);
  expect(secondPass.docComment.emitAsTsdoc()).toContain('<input disabled type="text">');
});

test('constructed boolean HTML attributes preserve spacingAfterValue', () => {
  const configuration: TSDocConfiguration = new TSDocConfiguration();
  const startTag: DocHtmlStartTag = new DocHtmlStartTag({
    configuration,
    name: 'input',
    htmlAttributes: [
      new DocHtmlAttribute({
        configuration,
        name: 'disabled',
        spacingAfterValue: ' '
      }),
      new DocHtmlAttribute({
        configuration,
        name: 'required'
      })
    ]
  });

  expect(startTag.emitAsHtml()).toBe('<input disabled required>');
});

test('boolean media HTML attributes parse without an equals sign', () => {
  const parserContext: ReturnType<TSDocParser['parseString']> = new TSDocParser().parseString(
    '/**\n * <video disablepictureinpicture disableremoteplayback>\n * </video>\n */'
  );

  expect(parserContext.log.messages).toHaveLength(0);
  expect(parserContext.docComment.emitAsTsdoc()).toContain(
    '<video disablepictureinpicture disableremoteplayback>'
  );
});

test('credentialless and hidden HTML attributes parse without an equals sign', () => {
  const parserContext: ReturnType<TSDocParser['parseString']> = new TSDocParser().parseString(
    '/**\n * <iframe credentialless></iframe> <div hidden></div>\n */'
  );

  expect(parserContext.log.messages).toHaveLength(0);
  const emitted: string = parserContext.docComment.emitAsTsdoc();
  expect(emitted).toContain('<iframe credentialless>');
  expect(emitted).toContain('<div hidden>');
});

test('01 HTML start tags: simple, positive', () => {
  TestHelpers.parseAndMatchNodeParserSnapshot(
    [
      '/**',
      ' * <tag/>',
      ' * <tag-a />',
      ' * <tag-b ><tag-c />',
      ' * <tag-d',
      ' * >',
      ' * <tag-e',
      ' *      />  ',
      ' */'
    ].join('\n')
  );
});

test('02 HTML start tags: simple, negative', () => {
  TestHelpers.parseAndMatchNodeParserSnapshot(
    ['/**', ' * < tag/>', ' * <tag -a />', ' * <tag-b /<tag-c / >', ' * <tag-d', ' */'].join('\n')
  );
});

test('03 HTML start tags: with attributes, positive', () => {
  TestHelpers.parseAndMatchNodeParserSnapshot(
    ['/**', ' * <tag-a attr-one="one" >', ' * <tag-b', ' *   attr-two', ' *   = "2"', ' * />', ' */'].join(
      '\n'
    )
  );
  TestHelpers.parseAndMatchNodeParserSnapshot(
    [
      '/**',
      ' * <tag-c attr-three="3" four=\'4\'/>',
      ' * <tag-d',
      ' *   attr-five',
      ' *   = "5"',
      ' *   six',
      " *   = '6'",
      ' * />',
      ' */'
    ].join('\n')
  );
  TestHelpers.parseAndMatchNodeParserSnapshot(
    [
      '/**',
      ' * <tag-e attr-one="one" two=\'two\'/>',
      ' * <tag-f',
      ' *   attr-one',
      ' *   = "one"',
      ' *   two',
      " *   = 'two'",
      ' * />',
      ' */'
    ].join('\n')
  );
});

test('04 HTML start tags: with attributes, negative', () => {
  TestHelpers.parseAndMatchNodeParserSnapshot(
    [
      '/**',
      ' * <tag-a attr -one="one" />',
      ' * <tag-b attr- two="two" />',
      ' * <tag-c attr-three=\'three" />',
      ' * <tag-d attr-four=@"four" />',
      ' * <tag-e attr-five@="five" />',
      ' * <tag-f attr-six="six"seven="seven" />',
      ' */'
    ].join('\n')
  );
  TestHelpers.parseAndMatchNodeParserSnapshot(
    ['/**', ' * <tag-g attr="multi', ' * line" />', ' */'].join('\n')
  );
});

test('05 Eclipsed TSDoc', () => {
  TestHelpers.parseAndMatchNodeParserSnapshot(['/**', ' * <tag attr-one="@tag" />', ' */'].join('\n'));
});

test('06 Closing tags, positive', () => {
  TestHelpers.parseAndMatchNodeParserSnapshot(
    ['/**', ' * </tag-a>', ' * </tag-b  >', ' * </tag-c', ' *   >', ' */'].join('\n')
  );
});

test('07 Closing tags, negative', () => {
  TestHelpers.parseAndMatchNodeParserSnapshot(
    ['/**', ' * </tag-a/>', ' * </ tag-b>', ' * </tag-c', ' */'].join('\n')
  );
});

test('08 Unusual HTML names, positive', () => {
  TestHelpers.parseAndMatchNodeParserSnapshot(
    ['/**', ' * <a1/>', ' * <a-a>', ' * <a--9->', ' */'].join('\n')
  );
});

test('09 Unusual HTML names, negative', () => {
  TestHelpers.parseAndMatchNodeParserSnapshot(['/**', ' * <1a/>', ' * <a.a>', ' * <_a>', ' */'].join('\n'));
});

test('10 Supported HTML elements, positive', () => {
  const config: TSDocConfiguration = new TSDocConfiguration();
  config.setSupportedHtmlElements(['a', 'b', 'c']);

  TestHelpers.parseAndMatchNodeParserSnapshot(
    ['/**', ' * <a>', ' * <b/>', ' * </c>', ' */'].join('\n'),
    config
  );
});

test('11 Supported HTML elements, negative', () => {
  const config: TSDocConfiguration = new TSDocConfiguration();
  config.setSupportedHtmlElements(['d']);
  config.validation.reportUnsupportedHtmlElements = true;

  TestHelpers.parseAndMatchNodeParserSnapshot(
    ['/**', ' * <a>', ' * <b>', ' * <c>', ' */'].join('\n'),
    config
  );
});

test('12 Forbidding all HTML elements, negative', () => {
  const config: TSDocConfiguration = new TSDocConfiguration();
  config.setSupportedHtmlElements([]);
  config.validation.reportUnsupportedHtmlElements = true;

  TestHelpers.parseAndMatchNodeParserSnapshot(
    ['/**', ' * <a>', ' * <b>', ' * <c>', ' */'].join('\n'),
    config
  );
});
