const OrderManagement = require('../../src/core/OrderManagement');
const { RequestType, ResponseType } = require('../../src/core/enums');
const { OrderRequest } = require('../../src/core/models');

describe('Exchange Integration', () => {
    let oms;
    let actualSentOrders = [];
    let realDateNow;

    beforeEach(() => {
        actualSentOrders = [];
        realDateNow = Date.now;
        
        // Mock Date to within trading hours
        const mockTime = new Date('2023-01-01T10:30:00Z').getTime();
        Date.now = jest.fn(() => mockTime);

        oms = new OrderManagement({
            tradingHours: { start: '10:00', end: '13:00' },
            ordersPerSecond: 100,
            timezone: 'UTC'
        });

        // Capture actually sent orders
        oms.send = (order) => {
            actualSentOrders.push(order);
        };
    });

    afterEach(() => {
        Date.now = realDateNow;
    });

    test('should handle order flow', () => {
        const orders = [];
        for (let i = 1; i <= 5; i++) {
            orders.push(new OrderRequest(1, 100 + i, 10, 'B', i, RequestType.New));
        }

        // Send all orders
        orders.forEach(order => oms.onData(order));

        // Should have sent all orders (no throttling with high limit)
        expect(actualSentOrders.length).toBe(5);
        
        // Check order sequence
        const sentIds = actualSentOrders.map(o => o.m_orderId);
        expect(sentIds).toEqual([1, 2, 3, 4, 5]);
    });

    test('should maintain order sequence under load', () => {
        const orderIds = [];
        for (let i = 1; i <= 5; i++) {
            const order = new OrderRequest(1, 100, 10, 'B', i, RequestType.New);
            orderIds.push(i);
            oms.onData(order);
        }

        // Check that orders were sent in sequence
        const sentIds = actualSentOrders.map(o => o.m_orderId);
        expect(sentIds).toEqual(orderIds);
    });
});