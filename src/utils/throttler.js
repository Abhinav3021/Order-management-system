class Throttler {
    constructor(limitPerSecond) {
        this.limit = limitPerSecond;
        this.count = 0;
        this.currentSecond = Math.floor(Date.now() / 1000);
    }

    check() {
        const now = Math.floor(Date.now() / 1000);
        if (now !== this.currentSecond) {
            this.currentSecond = now;
            this.count = 0;
        }
        
        if (this.count < this.limit) {
            this.count++;
            return true;
        }
        return false;
    }
}

module.exports = Throttler;