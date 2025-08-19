const config = require('config');
const defaultConfig = require('./src/config/default.json');

module.exports = {
    get: (key) => {
        try {
            return config.get(key);
        } catch (e) {
            return defaultConfig[key];
        }
    }
};