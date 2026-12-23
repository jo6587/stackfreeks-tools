# JWT Decoder

> Live: https://tools.stackfreeks.com/tools/jwt-decoder/

Read a JSON Web Token in the browser: how long it still works, what is risky about it, and whether the signature is right.

## Features
- The token in three colors, and a bar from its start to its end with a mark for now
- Finds the token in an `Authorization` line, JSON or a URL
- Warnings: alg none, missing exp, common or short secrets, milliseconds, secret data inside
- Signature check for HS, RS, PS, ES and EdDSA with a secret, PEM, JWK or JWKS (Web Crypto, nothing is sent)
- What each claim means; long numbers are shown exactly as sent
- Server code for Node.js (jose) and Python (PyJWT) with the same alg, iss and aud

## Tech
- Pure HTML/CSS/JavaScript, no dependencies
- The example tokens are made up and signed in the page when it opens
