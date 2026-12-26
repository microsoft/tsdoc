// Copyright (c) Microsoft Corporation. All rights reserved. Licensed under the MIT license.
// See LICENSE in the project root for license information.

import * as path from 'node:path';
import { RuleTester } from 'eslint';
import * as plugin from '../index';

const ruleTester: RuleTester = new RuleTester();
ruleTester.run('"tsdoc/syntax" rule', plugin.rules.syntax, {
  valid: [
    '/**\nA great function!\n */\nfunction foobar() {}\n',
    '/**\nA great class!\n */\nclass FooBar {}\n',
    '/** @jsx h */',
    {
      code: '/** @description A workspace tag */\nfunction foobar() {}\n',
      languageOptions: {
        parserOptions: {
          tsconfigRootDir: path.resolve(__dirname, '../../src/tests/workspace/packages/example')
        }
      }
    }
  ],
  invalid: [
    {
      code: '/**\n * This `is wrong\n */\nfunction foobar() {}\n',
      errors: [
        {
          messageId: 'tsdoc-code-span-missing-delimiter'
        }
      ]
    },
    {
      code: '/**\n * This `is wrong\n */\nclass FooBar {}\n',
      errors: [
        {
          messageId: 'tsdoc-code-span-missing-delimiter'
        }
      ]
    }
  ]
});
