// Copyright (c) Microsoft Corporation. All rights reserved. Licensed under the MIT license.
// See LICENSE in the project root for license information.

import { TSDocConfiguration } from '../../configuration/TSDocConfiguration';
import { TSDocParser } from '../TSDocParser';
import { TestHelpers } from './TestHelpers';

test('00 Tokenizer simple case', () => {
  TestHelpers.parseAndMatchNodeParserSnapshot(
    [
      '/**',
      ' * line 1 ', // extra space at end of line
      ' * line 2',
      ' */'
    ].join('\n')
  );
});

test('01 Tokenizer degenerate cases', () => {
  TestHelpers.parseAndMatchNodeParserSnapshot('/***/');

  TestHelpers.parseAndMatchNodeParserSnapshot(['/**', ' *', ' */'].join('\n'));

  TestHelpers.parseAndMatchNodeParserSnapshot(['/**', ' ', ' ', ' */'].join('\n'));
});

test('02 Backslash escapes: positive examples', () => {
  TestHelpers.parseAndMatchNodeParserSnapshot(['/**', ' * \\$\\@param', ' */'].join('\n'));
});

test('Literal backslashes inside HTML code tags', () => {
  const parser: TSDocParser = new TSDocParser();
  const { messages } = parser.parseString('/** <code>\\n</code> */').log;
  expect(messages).toHaveLength(1);
  expect(messages[0].unformattedText).toContain('Use two backslashes for a literal backslash');
  expect(parser.parseString('/** <code>\\\\n</code> */').log.messages).toHaveLength(0);
});

test('Literal backslashes inside inline tags', () => {
  const configuration: TSDocConfiguration = new TSDocConfiguration();
  configuration.validation.ignoreUndefinedTags = true;
  const parser: TSDocParser = new TSDocParser(configuration);
  const { messages } = parser.parseString('/** {@one \\n} */').log;
  expect(messages[0].unformattedText).toBe(
    'Error reading inline TSDoc tag: ' +
      'A backslash can only be used to escape a punctuation character. ' +
      'Use two backslashes for a literal backslash.'
  );
  expect(parser.parseString('/** {@one \\\\n} */').log.messages).toHaveLength(0);
});

test('03 Backslash escapes: negative examples', () => {
  TestHelpers.parseAndMatchNodeParserSnapshot(
    ['/**', ' * letter: \\A space: \\  end of line: \\', ' */'].join('\n')
  );
});
