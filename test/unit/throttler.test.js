const Throttler = require('../../src/utils/throttler');

describe('Throttler', () => {
    let throttler;
    let realDateNow;

    beforeEach(() => {
        realDateNow = Date.now;
        Date.now = jest.fn(() => 1000); // Start at 1 second
        throttler = new Throttler(2); // 2 requests per second
    });

    afterEach(() => {
        Date.now = realDateNow;
    });

    test('should allow requests within limit', () => {
        expect(throttler.check()).toBe(true); // 1st request
        expect(throttler.check()).toBe(true); // 2nd request
        expect(throttler.count).toBe(2);
    });

    test('should throttle requests beyond limit in same second', () => {
        expect(throttler.check()).toBe(true); // 1st
        expect(throttler.check()).toBe(true); // 2nd
        expect(throttler.check()).toBe(false); // 3rd - throttled
        expect(throttler.count).toBe(2);
    });

    test('should reset counter when new second starts', () => {
        // Use up the limit
        expect(throttler.check()).toBe(true);
        expect(throttler.check()).toBe(true);
        expect(throttler.check()).toBe(false);

        // Move to next second
        Date.now = jest.fn(() => 2000);
        
        expect(throttler.check()).toBe(true); // Should work again
        expect(throttler.count).toBe(1);
    });

    test('should handle multiple second transitions', () => {
        // First second
        expect(throttler.check()).toBe(true);
        Date.now = jest.fn(() => 1500); // Same second
        expect(throttler.check()).toBe(true);
        expect(throttler.check()).toBe(false);

        // Second second
        Date.now = jest.fn(() => 2000);
        expect(throttler.check()).toBe(true);
        expect(throttler.check()).toBe(true);
        expect(throttler.check()).toBe(false);

        // Third second
        Date.now = jest.fn(() => 3000);
        expect(throttler.check()).toBe(true);
        expect(throttler.count).toBe(1);
    });

    test('should handle large time jumps', () => {
        expect(throttler.check()).toBe(true);
        
        // Jump 5 seconds
        Date.now = jest.fn(() => 6000);
        
        expect(throttler.check()).toBe(true);
        expect(throttler.count).toBe(1);
    });
});