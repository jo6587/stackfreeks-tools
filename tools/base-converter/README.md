# Number Base Converter — StackFreeks Tools

Converts whole numbers between binary, octal, decimal and hexadecimal in the browser. Nothing is sent anywhere.

**Live URL:** https://tools.stackfreeks.com/tools/base-converter/

- Four boxes, edit any of them. BigInt, up to 10,000 digits.
- Bit board (8, 16, 32, 64 bits): press a bit to flip it. Signed values use two's complement.
- The same bits read as a number, a CSS color, a `chmod` mode or an IPv4 address, with a line to paste.
- Errors show under the box that has them, and the other boxes stay empty until it is fixed.

`index.html` is the whole tool. Shared parts: `/shared/sf.css`, `/shared/tool-ui.css`, `/shared/tool-ui.js`, `/shared/i18n.js`.
