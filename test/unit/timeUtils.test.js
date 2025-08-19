const { isWithinTradingHours } = require('../../src/utils/timeUtils');

describe('timeUtils', () => {
    describe('isWithinTradingHours', () => {
        let realDateNow;

        beforeEach(() => {
            realDateNow = Date.now;
        });

        afterEach(() => {
            Date.now = realDateNow;
        });

        test('should return true when current time is within trading hours', () => {
            // Mock current time to 11:00 AM (within 10:00-13:00)
            Date.now = jest.fn(() => new Date('2023-01-01T11:00:00Z').getTime());
            
            const result = isWithinTradingHours('10:00', '13:00', 'UTC');
            expect(result).toBe(true);
        });

        test('should return false when current time is before trading hours', () => {
            // Mock current time to 9:00 AM (before 10:00-13:00)
            Date.now = jest.fn(() => new Date('2023-01-01T09:00:00Z').getTime());
            
            const result = isWithinTradingHours('10:00', '13:00', 'UTC');
            expect(result).toBe(false);
        });

        test('should return false when current time is after trading hours', () => {
            // Mock current time to 14:00 PM (after 10:00-13:00)
            Date.now = jest.fn(() => new Date('2023-01-01T14:00:00Z').getTime());
            
            const result = isWithinTradingHours('10:00', '13:00', 'UTC');
            expect(result).toBe(false);
        });

        test('should handle exact start and end times', () => {
            // Mock current time to exactly 10:00 AM
            Date.now = jest.fn(() => new Date('2023-01-01T10:00:00Z').getTime());
            
            const result = isWithinTradingHours('10:00', '13:00', 'UTC');
            expect(result).toBe(true);

            // Mock current time to exactly 13:00 PM
            Date.now = jest.fn(() => new Date('2023-01-01T13:00:00Z').getTime());
            
            const result2 = isWithinTradingHours('10:00', '13:00', 'UTC');
            expect(result2).toBe(true);
        });

        test('should handle invalid timezone gracefully', () => {
            Date.now = jest.fn(() => new Date('2023-01-01T11:00:00Z').getTime());
            
            const result = isWithinTradingHours('10:00', '13:00', 'Invalid/Timezone');
            expect(result).toBe(false);
        });
    });
});