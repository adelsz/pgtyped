import {
  checkServerFinalMessage,
  createClientSASLContinueResponse,
  createInitialSASLResponse,
} from './sasl-helpers.js';

test('createInitialSASLResponse', () => {
  const { clientNonce, response } = createInitialSASLResponse();
  expect(clientNonce.length).toEqual(24);
  expect(response).toMatch(/^n,,n=\*,r=.{24}/);
});

test('createInitialSASLResponse creates random nonces', () => {
  const { clientNonce: nonce1 } = createInitialSASLResponse();
  const { clientNonce: nonce2 } = createInitialSASLResponse();
  expect(nonce1).not.toEqual(nonce2);
});

test('createClientSASLContinueResponse to fail when not giving it correct SASLData', () => {
  expect(() => createClientSASLContinueResponse('', '', '')).toThrow();
});
test('createClientSASLContinueResponse to fail when nonce is missing in SASLData', () => {
  expect(() => createClientSASLContinueResponse('', '', 's=1,i=1')).toThrow(
    'SASL: SCRAM-SERVER-FIRST-MESSAGE: nonce missing',
  );
});
test('createClientSASLContinueResponse to fail when salt is missing in SASLata', () => {
  expect(() => createClientSASLContinueResponse('', '', 'r=1,i=1')).toThrow(
    'SASL: SCRAM-SERVER-FIRST-MESSAGE: salt missing',
  );
});
test('createClientSASLContinueResponse to fail when iteration is missing in SASLata', () => {
  expect(() => createClientSASLContinueResponse('', '', 'r=1,s=abcd')).toThrow(
    'SASL: SCRAM-SERVER-FIRST-MESSAGE: iteration missing',
  );
});
test('createClientSASLContinueResponse to fail when SASLData does not contain client nonce in server nonce', () => {
  expect(() =>
    createClientSASLContinueResponse('password', '2', 'r=1,s=abcd,i=1'),
  ).toThrow(
    'SASL: SCRAM-SERVER-FIRST-MESSAGE: server nonce does not start with client nonce',
  );
});
test('createClientSASLContinueResponse works as expected', () => {
  const clientNonce = 'a';
  const { response, calculatedServerSignature } =
    createClientSASLContinueResponse(
      'password',
      clientNonce,
      'r=ab,s=abcd,i=1',
    );
  expect(response).toEqual(
    'c=biws,r=ab,p=mU8grLfTjDrJer9ITsdHk0igMRDejG10EJPFbIBL3D0=',
  );
  expect(calculatedServerSignature).toEqual(
    'jwt97IHWFn7FEqHykPTxsoQrKGOMXJl/PJyJ1JXTBKc=',
  );
});
test('checkServerFinalMessage is failing when server signature is missing', () => {
  expect(() => checkServerFinalMessage('', 'abcd')).toThrow(
    'SASL: SCRAM-SERVER-FINAL-MESSAGE: server signature is missing',
  );
});

test('checkServerFinalMessage is failing when server signature is not base64', () => {
  expect(() => checkServerFinalMessage('v=x1', 'abcd')).toThrow(
    'SASL: SCRAM-SERVER-FINAL-MESSAGE: server signature must be base64',
  );
});

test(
  'checkServerFinalMessage is failing when server signature does not match calculated server signature at client' +
    ' side',
  () => {
    expect(() => checkServerFinalMessage('v=xyzq', 'abcd')).toThrow(
      'SASL: SCRAM-SERVER-FINAL-MESSAGE: server signature does not match',
    );
  },
);

test('checkServerFinalMessage does not throw an error when it should suppose to work', () => {
  expect(() => checkServerFinalMessage('v=abcd', 'abcd')).not.toThrow();
});

// HMAC-SHA256 zero-pads keys shorter than its 64-byte block but hashes longer
// ones, so a stray trailing NUL on the password only changes the proof once the
// password reaches 64 bytes.  Nonces, salt and iteration count are taken from
// the RFC 7677 example; the expected values were computed with node-postgres
// (pg/lib/crypto/sasl.js) and cross-checked against Node's crypto.pbkdf2Sync.
test('createClientSASLContinueResponse works with a 64-byte password', () => {
  const { response, calculatedServerSignature } =
    createClientSASLContinueResponse(
      'x'.repeat(64),
      'rOprNGfwEbeRWgbNEkqO',
      'r=rOprNGfwEbeRWgbNEkqO%hvYDpWUa2RaTCAfuxFIlj)hNlF$k0,s=W22ZaJ0SNY7soEsUEjb6gQ==,i=4096',
    );
  expect(response).toEqual(
    'c=biws,r=rOprNGfwEbeRWgbNEkqO%hvYDpWUa2RaTCAfuxFIlj)hNlF$k0,p=TIkWI7fUjHduAg6vBHJcxCFSCQbfUm1I08tVX3nnUAA=',
  );
  expect(calculatedServerSignature).toEqual(
    'UBxsabOuVe95cKr2usFRHJBUhFIwMW/C/RFBQSzY3Os=',
  );
});
