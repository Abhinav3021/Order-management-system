Order Management System (OMS)
Overview
This is an Order Management System implementation that handles order routing to exchanges with features like trading hour enforcement, order throttling, and request modification handling. The system is designed to process orders from upstream systems and manage their delivery to exchanges according to configurable rules.

Key Features
Trading Hours Enforcement: Only sends orders during configured trading hours

Order Throttling: Limits orders per second to prevent exchange flooding

Request Handling: Supports New, Modify, and Cancel order operations

Response Processing: Tracks order responses with latency measurements

Queue Management: Handles order backpressure with intelligent queueing

System Requirements
Node.js (v14 or higher recommended)

npm or yarn

Installation
Clone the repository:

bash
cd order-management-system
Install dependencies:


npm install
Configuration
The system can be configured with these parameters (defaults shown):

javascript
{
  tradingHours: { 
    start: '10:00',  // Trading session start time (HH:MM)
    end: '13:00'     // Trading session end time (HH:MM)
  },
  ordersPerSecond: 100, // Order rate limit
  timezone: 'Asia/Kolkata' // Timezone for trading hours
}
Usage
Initialization
javascript
const { OrderManagement } = require('./orderManagement');

const oms = new OrderManagement({
  tradingHours: { start: '09:30', end: '16:00' },
  ordersPerSecond: 50,
  timezone: 'America/New_York'
});
Processing Orders
javascript
// Example order request
const order = {
  m_orderId: 12345,
  m_requestType: RequestType.New,
  m_symbolId: 1,
  m_price: 100.50,
  m_qty: 200,
  m_side: 'B'
};

// Send order to OMS
oms.onData(order);
Handling Responses
Responses are automatically processed and persisted by the system.

Testing
The system includes comprehensive unit tests. To run them:

bash
npm test
Test coverage includes:

Trading hours enforcement

Order throttling

Modify/Cancel operations

Response processing

Queue management

Design Decisions
Time Management: Uses JavaScript Date API with timezone support for accurate trading hour calculations

Throttling: Implements a simple but effective per-second counter with queueing

Queue Processing: Processes queued orders every 50ms for good throughput/latency balance

Modify/Cancel Handling: Special logic maintains queue consistency for these operations

Response Tracking: Uses high-resolution timestamps for accurate latency measurement

Performance Considerations
Designed to handle bursts of orders with predictable throttling

Queue processing interval (50ms) can be adjusted for different latency requirements

For very high throughput systems, consider:

Adding worker threads

Implementing priority queueing

Batching persistence operations

Limitations
Current implementation is single-threaded (Node.js event loop)

Persistence is mocked - would need database integration for production

No retry logic for failed order sends

File Structure
text
order-management-system/
├── src/
│   ├── core/
│   │   ├── OrderManagement.js
│   │   ├── models.js
│   │   └── enums.js
│   ├── utils/
│   │   ├── timeUtils.js
│   │   └── throttler.js
│   └── config/
│       └── default.json
├── test/
│   ├── unit/
│   │   ├── OrderManagement.test.js
│   │   ├── timeUtils.test.js
│   │   └── throttler.test.js
│   └── integration/
│       ├── exchange.test.js
│       └── persistence.test.js
├── jest.config.js
├── package.json
└── README.md


Scripts
npm test - Run all tests

npm run test:unit - Run only unit tests

npm run test:integration - Run only integration tests

npm run test:coverage - Run tests with coverage report

npm run test:watch - Run tests in watch mode