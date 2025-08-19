const { DateTime } = require('luxon');

function isWithinTradingHours(startTime, endTime, timezone) {
    try {
        const now = DateTime.now().setZone(timezone);
        const [startHour, startMinute] = startTime.split(':').map(Number);
        const [endHour, endMinute] = endTime.split(':').map(Number);
        
        const start = now.set({ hour: startHour, minute: startMinute, second: 0, millisecond: 0 });
        const end = now.set({ hour: endHour, minute: endMinute, second: 0, millisecond: 0 });
        
        return now >= start && now <= end;
    } catch (error) {
        console.error('Error checking trading hours:', error);
        return false;
    }
}

module.exports = { isWithinTradingHours };