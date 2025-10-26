/**
 * Backend Unit Tests - Credentials Utility
 * Tests password generation, hashing, and validation
 */

import {
  generatePasswordFromBirthdate,
  hashPassword,
  verifyPassword,
  validateBirthdate,
  formatPatientNumber
} from '../../src/utils/credentials';

describe('Backend Credentials Utility', () => {
  describe('generatePasswordFromBirthdate', () => {
    it('should generate 6-digit password from YYYY-MM-DD format', () => {
      const testCases = [
        { birthdate: '1997-01-15', expected: '970115' },
        { birthdate: '1970-01-01', expected: '700101' },
        { birthdate: '2000-12-31', expected: '001231' },
        { birthdate: '1985-06-20', expected: '850620' },
      ];

      testCases.forEach(({ birthdate, expected }) => {
        const password = generatePasswordFromBirthdate(birthdate);
        expect(password).toBe(expected);
        expect(password).toHaveLength(6);
      });
    });

    it('should throw error for invalid date format', () => {
      const invalidDates = [
        '97-01-15',
        '1997/01/15',
        '19970115',
        'invalid',
        '1997-1-15',
      ];

      invalidDates.forEach(invalidDate => {
        expect(() => generatePasswordFromBirthdate(invalidDate)).toThrow(
          'Invalid birthdate format. Expected YYYY-MM-DD'
        );
      });
    });
  });

  describe('hashPassword', () => {
    it('should hash password using bcrypt', async () => {
      const password = '970115';
      const hash = await hashPassword(password);

      expect(hash).toBeTruthy();
      expect(hash).not.toBe(password);
      expect(hash).toMatch(/^\$2[ayb]\$.{56}$/); // bcrypt hash format
    });

    it('should generate different hashes for same password', async () => {
      const password = '850620';
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);

      expect(hash1).not.toBe(hash2); // bcrypt salts are random
    });

    it('should handle edge cases', async () => {
      const edgeCases = [
        '000000', // All zeros
        '123456', // Simple sequence
        '999999', // All nines
      ];

      for (const password of edgeCases) {
        const hash = await hashPassword(password);
        expect(hash).toBeTruthy();
        expect(hash).toMatch(/^\$2[ayb]\$.{56}$/);
      }
    });
  });

  describe('verifyPassword', () => {
    it('should verify correct password against hash', async () => {
      const password = '970115';
      const hash = await hashPassword(password);

      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    it('should reject incorrect password', async () => {
      const correctPassword = '970115';
      const wrongPassword = '970116';
      const hash = await hashPassword(correctPassword);

      const isValid = await verifyPassword(wrongPassword, hash);
      expect(isValid).toBe(false);
    });

    it('should be timing-safe (same execution time for correct/incorrect)', async () => {
      const password = '970115';
      const hash = await hashPassword(password);

      // Measure correct password verification time
      const start1 = Date.now();
      await verifyPassword(password, hash);
      const time1 = Date.now() - start1;

      // Measure incorrect password verification time
      const start2 = Date.now();
      await verifyPassword('999999', hash);
      const time2 = Date.now() - start2;

      // Times should be similar (within 100ms tolerance for bcrypt)
      expect(Math.abs(time1 - time2)).toBeLessThan(100);
    });

    it('should handle malformed hash gracefully', async () => {
      const password = '970115';
      const malformedHash = 'not-a-valid-hash';

      const isValid = await verifyPassword(password, malformedHash);
      expect(isValid).toBe(false);
    });
  });

  describe('validateBirthdate', () => {
    it('should accept valid birthdates', () => {
      const validDates = [
        '1997-01-15',
        '1970-01-01',
        '2000-12-31',
        '1985-06-20',
        '1990-02-28', // Not a leap year
        '2000-02-29', // Leap year
      ];

      validDates.forEach(date => {
        expect(validateBirthdate(date)).toBe(true);
      });
    });

    it('should reject invalid date formats', () => {
      const invalidFormats = [
        '97-01-15',       // Short year
        '1997/01/15',     // Wrong separator
        '1997-1-15',      // Missing zero padding
        '19970115',       // No separators
        'invalid',        // Not a date
      ];

      invalidFormats.forEach(date => {
        expect(validateBirthdate(date)).toBe(false);
      });
    });

    it('should reject impossible dates', () => {
      const impossibleDates = [
        '1997-02-30',     // February only has 28/29 days
        '1997-13-01',     // Month > 12
        '1997-01-32',     // Day > 31
        '1997-00-15',     // Month 0
        '1997-01-00',     // Day 0
        '1999-02-29',     // Not a leap year
      ];

      impossibleDates.forEach(date => {
        expect(validateBirthdate(date)).toBe(false);
      });
    });

    it('should reject future dates', () => {
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1);
      const futureDateString = futureDate.toISOString().split('T')[0];

      expect(validateBirthdate(futureDateString)).toBe(false);
    });

    it('should reject dates older than 120 years', () => {
      const oldDate = new Date();
      oldDate.setFullYear(oldDate.getFullYear() - 121);
      const oldDateString = oldDate.toISOString().split('T')[0];

      expect(validateBirthdate(oldDateString)).toBe(false);
    });

    it('should accept today as valid birthdate', () => {
      const today = new Date().toISOString().split('T')[0];
      expect(validateBirthdate(today)).toBe(true);
    });
  });

  describe('formatPatientNumber', () => {
    it('should format patient number for display (new format: P{YYYYMMDD}{SEQ})', () => {
      const testCases = [
        { input: 'P20251009001', expected: 'P20251009-001' },
        { input: 'P20241231123', expected: 'P20241231-123' },
        { input: 'P20260101999', expected: 'P20260101-999' },
      ];

      testCases.forEach(({ input, expected }) => {
        expect(formatPatientNumber(input)).toBe(expected);
      });
    });

    it('should return original if format is invalid', () => {
      const invalidNumbers = [
        'P2025001',     // Old format (8 chars)
        'P202500',      // Too short
        'P202510090011', // Too long
        '20251009001',  // Missing P
        'INVALID',      // Wrong format
      ];

      invalidNumbers.forEach(num => {
        expect(formatPatientNumber(num)).toBe(num);
      });
    });
  });

  describe('Integration: Password Generation and Verification Flow', () => {
    it('should complete full password lifecycle', async () => {
      // Step 1: Generate password from birthdate
      const birthdate = '1995-06-20';
      const password = generatePasswordFromBirthdate(birthdate);
      expect(password).toBe('950620');

      // Step 2: Hash the password
      const hashedPassword = await hashPassword(password);
      expect(hashedPassword).toBeTruthy();

      // Step 3: Verify correct password
      const isCorrectValid = await verifyPassword(password, hashedPassword);
      expect(isCorrectValid).toBe(true);

      // Step 4: Reject incorrect password
      const isIncorrectValid = await verifyPassword('999999', hashedPassword);
      expect(isIncorrectValid).toBe(false);
    });

    it('should validate birthdate before processing', async () => {
      const validBirthdate = '1990-05-15';
      const invalidBirthdate = '1990-13-45';

      // Valid birthdate
      expect(validateBirthdate(validBirthdate)).toBe(true);
      const password1 = generatePasswordFromBirthdate(validBirthdate);
      expect(password1).toBe('900515');

      // Invalid birthdate
      expect(validateBirthdate(invalidBirthdate)).toBe(false);
      expect(() => generatePasswordFromBirthdate(invalidBirthdate)).toThrow();
    });
  });
});
