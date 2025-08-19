module.exports = {
    Logon: class {
        constructor(username, password) {
            this.username = username;
            this.password = password;
        }
    },
    
    Logout: class {
        constructor(username) {
            this.username = username;
        }
    },
    
    OrderRequest: class {
        constructor(symbolId, price, qty, side, orderId, requestType) {
            this.m_symbolId = symbolId;
            this.m_price = price;
            this.m_qty = qty;
            this.m_side = side;
            this.m_orderId = orderId;
            this.m_requestType = requestType;
        }
    },
    
    OrderResponse: class {
        constructor(orderId, responseType) {
            this.m_orderId = orderId;
            this.m_responseType = responseType;
        }
    }
};