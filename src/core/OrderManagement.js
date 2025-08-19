const { DateTime } = require('luxon');
const { RequestType, ResponseType } = require('./enums');
const { Logon, Logout, OrderRequest, OrderResponse } = require('./models');
const { isWithinTradingHours } = require('../utils/timeUtils');
const Throttler = require('../utils/throttler');

class OrderManagement {
    constructor(config) {
        // Configuration
        this.tradingHours = config.tradingHours || { start: '10:00', end: '13:00' };
        this.ordersPerSecond = config.ordersPerSecond || 100;
        this.timezone = config.timezone || 'Asia/Kolkata';
        
        // State
        this.isTradingTime = false;
        this.throttler = new Throttler(this.ordersPerSecond);
        this.orderQueue = [];
        this.pendingResponses = new Map();
        
        // Initialize
        this.checkTradingTime();
        setInterval(() => this.checkTradingTime(), 1000);
        setInterval(() => this.processQueue(), 50);
    }

    checkTradingTime() {
        const shouldBeTrading = isWithinTradingHours(
            this.tradingHours.start, 
            this.tradingHours.end, 
            this.timezone
        );
        
        if (shouldBeTrading && !this.isTradingTime) {
            this.isTradingTime = true;
            this.sendLogon();
        } else if (!shouldBeTrading && this.isTradingTime) {
            this.isTradingTime = false;
            this.sendLogout();
            // Clear queue when trading ends
            this.orderQueue = [];
        }
    }

    onData(request) {
        if (!this.isTradingTime) {
            // Immediately reject orders outside trading hours
            this.persistResponse({
                orderId: request.m_orderId,
                responseType: ResponseType.Reject,
                latency: 0,
                timestamp: new Date().toISOString(),
                reason: 'Outside trading hours'
            });
            return;
        }

        // Handle modify/cancel for queued orders
        if (request.m_requestType === RequestType.Modify || 
            request.m_requestType === RequestType.Cancel) {
            
            const index = this.orderQueue.findIndex(o => o.m_orderId === request.m_orderId);
            if (index !== -1) {
                if (request.m_requestType === RequestType.Modify) {
                    // Update the queued order
                    this.orderQueue[index].m_price = request.m_price;
                    this.orderQueue[index].m_qty = request.m_qty;
                } else if (request.m_requestType === RequestType.Cancel) {
                    // Remove from queue
                    this.orderQueue.splice(index, 1);
                }
                return;
            }
        }

        // For new orders or modify/cancel for non-queued orders
        if (this.throttler.check()) {
            this.sendOrder(request);
        } else {
            this.orderQueue.push(request);
        }
    }

    processQueue() {
        if (!this.isTradingTime || this.orderQueue.length === 0) return;
        
        while (this.throttler.check() && this.orderQueue.length > 0) {
            const order = this.orderQueue.shift();
            this.sendOrder(order);
        }
    }

    sendOrder(request) {
        if (!this.isTradingTime) return;
        
        this.pendingResponses.set(request.m_orderId, {
            request,
            sentTime: process.hrtime.bigint()
        });
        this.send(request);
    }

    onData(response) {
        const pending = this.pendingResponses.get(response.m_orderId);
        if (pending) {
            const receivedTime = process.hrtime.bigint();
            const latency = Number(receivedTime - pending.sentTime) / 1000; // microseconds
            
            this.persistResponse({
                orderId: response.m_orderId,
                responseType: response.m_responseType,
                latency: latency,
                timestamp: new Date().toISOString()
            });
            
            this.pendingResponses.delete(response.m_orderId);
        }
    }

    persistResponse(response) {
        // In real implementation, this would write to database
        console.log('Persisting response:', response);
    }

    // These methods will be mocked in tests
    send(request) {
        console.log('Sending order to exchange:', request);
    }

    sendLogon() {
        console.log('Sending logon message');
    }

    sendLogout() {
        console.log('Sending logout message');
    }
}

module.exports = OrderManagement;