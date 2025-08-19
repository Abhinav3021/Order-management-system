const OrderManagement = require('../../src/core/OrderManagement');
const { RequestType, ResponseType } = require('../../src/core/enums');
const { OrderRequest } = require('../../src/core/models');

describe('OrderManagement', () => {
    let oms;
    let mockSend;
    let mockSendLogon;
    let mockSendLogout;
    let persistedResponses;
    let realDateNow;

    beforeEach(() => {
        mockSend = jest.fn();
        mockSendLogon = jest.fn();
        mockSendLogout = jest.fn();
        persistedResponses = [];

        // Store real Date.now
        realDateNow = Date.now;

        // Mock Date to within trading hours (10:30 AM UTC)
        const mockTime = new Date('2023-01-01T10:30:00Z').getTime();
        Date.now = jest.fn(() => mockTime);

        oms = new OrderManagement({
            tradingHours: { start: '10:00', end: '13:00' },
            ordersPerSecond: 2,
            timezone: 'UTC'
        });

        // Mock methods
        oms.send = mockSend;
        oms.sendLogon = mockSendLogon;
        oms.sendLogout = mockSendLogout;
        oms.persistResponse = (response) => persistedResponses.push(response);
    });

    afterEach(() => {
        // Restore real Date.now
        Date.now = realDateNow;
        jest.clearAllTimers();
    });

    const createOrder = (id, type = RequestType.New, price = 100, qty = 10) => {
        return new OrderRequest(1, price, qty, 'B', id, type);
    };

    test('should initialize with correct state', () => {
        expect(oms.isTradingTime).toBe(true);
        expect(oms.orderQueue).toHaveLength(0);
        expect(oms.pendingResponses.size).toBe(0);
    });

    test('should send orders immediately when under limit', () => {
        const order1 = createOrder(1);
        const order2 = createOrder(2);

        oms.onData(order1);
        oms.onData(order2);

        expect(mockSend).toHaveBeenCalledTimes(2);
        expect(oms.orderQueue).toHaveLength(0);
    });

    test('should queue orders when limit exceeded', () => {
        const order1 = createOrder(1);
        const order2 = createOrder(2);
        const order3 = createOrder(3);

        oms.onData(order1);
        oms.onData(order2);
        oms.onData(order3);

        expect(mockSend).toHaveBeenCalledTimes(2);
        expect(oms.orderQueue).toHaveLength(1);
        expect(oms.orderQueue[0].m_orderId).toBe(3);
    });

    test('should process queued orders when available', () => {
        const order1 = createOrder(1);
        const order2 = createOrder(2);
        const order3 = createOrder(3);

        oms.onData(order1);
        oms.onData(order2);
        oms.onData(order3);

        // Move time forward by 1 second to reset throttler
        const newTime = new Date('2023-01-01T10:30:01Z').getTime();
        Date.now = jest.fn(() => newTime);

        // Process queue manually since we're not using setInterval in tests
        oms.processQueue();

        expect(mockSend).toHaveBeenCalledTimes(3);
        expect(oms.orderQueue).toHaveLength(0);
    });

    test('should update queued order on modify request', () => {
        const order1 = createOrder(1);
        const order2 = createOrder(2);
        const order3 = createOrder(3);
        const modifyOrder = createOrder(3, RequestType.Modify, 150, 20);

        oms.onData(order1);
        oms.onData(order2);
        oms.onData(order3); // This gets queued
        oms.onData(modifyOrder);

        expect(oms.orderQueue).toHaveLength(1);
        expect(oms.orderQueue[0].m_price).toBe(150);
        expect(oms.orderQueue[0].m_qty).toBe(20);
    });

    test('should remove queued order on cancel request', () => {
        const order1 = createOrder(1);
        const order2 = createOrder(2);
        const order3 = createOrder(3);
        const cancelOrder = createOrder(3, RequestType.Cancel);

        oms.onData(order1);
        oms.onData(order2);
        oms.onData(order3); // This gets queued
        oms.onData(cancelOrder);

        expect(oms.orderQueue).toHaveLength(0);
        expect(mockSend).toHaveBeenCalledTimes(2);
    });

    test('should reject orders outside trading hours', () => {
        // Set time outside trading hours (2:00 PM UTC)
        const outsideTime = new Date('2023-01-01T14:00:00Z').getTime();
        Date.now = jest.fn(() => outsideTime);
        
        // Manually check trading time since setInterval isn't running
        oms.checkTradingTime();

        const order = createOrder(1);
        oms.onData(order);

        expect(mockSend).not.toHaveBeenCalled();
        expect(persistedResponses).toHaveLength(1);
        expect(persistedResponses[0].responseType).toBe(ResponseType.Reject);
    });

    test('should handle order responses with latency', () => {
        const order = createOrder(1);
        oms.onData(order);

        // Simulate response
        const response = { m_orderId: 1, m_responseType: ResponseType.Accept };
        oms.onData(response);

        expect(persistedResponses).toHaveLength(1);
        expect(persistedResponses[0].orderId).toBe(1);
        expect(persistedResponses[0].responseType).toBe(ResponseType.Accept);
        expect(persistedResponses[0].latency).toBeDefined();
    });

    test('should ignore responses for unknown orders', () => {
        const response = { m_orderId: 999, m_responseType: ResponseType.Accept };
        oms.onData(response);

        expect(persistedResponses).toHaveLength(0);
    });

    test('should send logon/logout messages when trading hours change', () => {
        // Start within trading hours
        expect(oms.isTradingTime).toBe(true);

        // Move outside trading hours (2:00 PM UTC)
        const outsideTime = new Date('2023-01-01T14:00:00Z').getTime();
        Date.now = jest.fn(() => outsideTime);
        oms.checkTradingTime();

        expect(mockSendLogout).toHaveBeenCalledTimes(1);
        expect(oms.isTradingTime).toBe(false);

        // Move back to trading hours (10:00 AM next day)
        const nextDayTime = new Date('2023-01-02T10:00:00Z').getTime();
        Date.now = jest.fn(() => nextDayTime);
        oms.checkTradingTime();

        expect(mockSendLogon).toHaveBeenCalledTimes(1);
        expect(oms.isTradingTime).toBe(true);
    });
});