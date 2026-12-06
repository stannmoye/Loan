import { describe, expect, it } from 'vitest';
import { decryptApplicationFormAnswers, encryptApplicationFormAnswers } from '../src/services/application-form-crypto.js';

describe('encrypted application form responses', () => {
  const key = '42'.repeat(32);
  const answers = { loan_purpose: 'Education', employment_status: 'Student' };

  it('round-trips answers with customer and application binding', () => {
    const encrypted = encryptApplicationFormAnswers(answers, key, 'customer-a', 'application-a');
    expect(encrypted.includes(Buffer.from('Education'))).toBe(false);
    expect(decryptApplicationFormAnswers(encrypted, key, 'customer-a', 'application-a')).toEqual(answers);
  });

  it('rejects ciphertext copied to another customer or application', () => {
    const encrypted = encryptApplicationFormAnswers(answers, key, 'customer-a', 'application-a');
    expect(() => decryptApplicationFormAnswers(encrypted, key, 'customer-b', 'application-a')).toThrow();
    expect(() => decryptApplicationFormAnswers(encrypted, key, 'customer-a', 'application-b')).toThrow();
  });
});
