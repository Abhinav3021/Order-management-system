const config = require('./config');
const OrderManagement = require('./src/core/OrderManagement');

// Initialize OMS with configuration
const oms = new OrderManagement({
    tradingHours: config.get('tradingHours'),
    ordersPerSecond: config.get('ordersPerSecond'),
    timezone: config.get('timezone')
});

console.log('Order Management System started');

// Example usage
// oms.onData(new OrderRequest(...));