const OrderManagement = require('../../src/core/OrderManagement');
const { RequestType, ResponseType } = require('../../src/core/enums');
const { OrderRequest, OrderResponse } = require('../../src/core/models');

describe('Persistence Integration', () => {
    let oms;
    let persistedData = [];
    let realDateNow;

    beforeEach(() => {
        persistedData = [];
        realDateNow = Date.now;
        
        // Mock Date to within trading hours
        const mockTime = new Date('2023-01-01T10:30:00Z').getTime();
        Date.now = jest.fn(() => mockTime);

        oms = new OrderManagement({
            tradingHours: { start: '10:00', end: '13:00' },
            ordersPerSecond: 10,
            timezone: 'UTC'
        });

        oms.persistResponse = (response) => {
            persistedData.push({
                ...response,
                persistedAt: new Date().toISOString()
            });
        };
    });

    afterEach(() => {
        Date.now = realDateNow;
    });

    test('should persist order responses with correct data', () => {
        const orders = [
            new OrderRequest(1, 100, 10, 'B', 1, RequestType.New),
            new OrderRequest(1, 101, 5, 'S', 2, RequestType.New)
        ];

        // Send orders
        orders.forEach(order => oms.onData(order));

        // Send responses
        const responses = [
            new OrderResponse(1, ResponseType.Accept),
            new OrderResponse(2, ResponseType.Reject)
        ];

        responses.forEach(response => oms.onData(response));

        expect(persistedData).toHaveLength(2);
        
        const acceptedOrder = persistedData.find(d => d.orderId === 1);
        const rejectedOrder = persistedData.find(d => d.orderId === 2);

        expect(acceptedOrder.responseType).toBe(ResponseType.Accept);
        expect(rejectedOrder.responseType).toBe(ResponseType.Reject);
        expect(acceptedOrder.latency).toBeDefined();
        expect(rejectedOrder.latency).toBeDefined();
    });

    test('should handle response persistence', () => {
        const orderCount = 3;
        
        // Send orders
        for (let i = 1; i <= orderCount; i++) {
            const order = new OrderRequest(1, 100, 10, 'B', i, RequestType.New);
            oms.onData(order);
        }

        // Send responses
        for (let i = 1; i <= orderCount; i++) {
            const response = new OrderResponse(i, ResponseType.Accept);
            oms.onData(response);
        }

        expect(persistedData).toHaveLength(orderCount);
        
        persistedData.forEach(response => {
            expect(response.orderId).toBeDefined();
            expect(response.responseType).toBe(ResponseType.Accept);
            expect(response.latency).toBeDefined();
        });
    });
});