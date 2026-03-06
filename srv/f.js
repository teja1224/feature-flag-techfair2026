// const cds = require('@sap/cds');
const axios = require('axios');

module.exports = (srv) => {
    const url = process.env.FF_URL
    const username = process.env.FF_USER
    const password = process.env.FF_PASS
    const auth = Buffer.from(`${username}:${password}`).toString('base64');

    // get data of single flag(no additional properties get here.)
    // works for both boolean and string type flag
    srv.on('getFlagValue', async (req) => {
        const { flagId } = req.data;

        try {
            const response = await axios({
                method: 'get',
                url: `${url}/api/v2/evaluate/${flagId}`,
                headers: {
                    'Authorization': `Basic ${auth}`,
                    'Content-Type': 'application/json'
                }
            });
            // api/v1/evaluate => returns 200 for flag enabled 204 for disable(Supports only flags with Boolean return type)
            return `BTP Flag Value: ${response.data.variation}`;

        } catch (err) {
            console.error("Direct Call Failed:", err.response?.data || err.message);
            return req.error(500, `Direct BTP Call Failed: ${err.message}`);
        }
    });
    // fetch all the flags details along with the additional properties
    srv.on('exportAllFlags', async (req) => {
        try {
            const response = await axios({
                method: 'get',
                url: `${url}/api/v1/features/export`,
                headers: {
                    'Authorization': `Basic ${auth}`,
                    'Content-Type': 'application/json'
                }
            })
            return JSON.stringify(response.data)
        } catch (err) {
            console.log("Export all flags data Failed", err.response?.data || err.message)
            return req.error(500, `Export all flags data Failed: ${err.message}`)
        }
    });
    // fetch all the flags details without the additional properties
    srv.on('evaluateAllFlags', async (req) => {
        const { flagIds } = req.data
        const idArray = flagIds.split(',')
        const queryParams = idArray.map(id => `flag=${id}`).join('&');
        try {
            const response = await axios({
                method: 'get',
                url: `${url}/api/v2/evaluateset?${queryParams}`,
                headers: {
                    'Authorization': `Basic ${auth}`,
                    'Content-Type': 'application/json'
                }
            })
            return JSON.stringify(response.data);
        }
        catch (err) {
            console.log("Failed evaluate all flags", err.response?.data || err.message)
            return req.error(500, `Evaluate all falgs failed: ${err.message}`)
        }
    })

    srv.on('getFlagMetadata', async (req) => {
        const { flagId } = req.data;
        try {
            const response = await axios({
                method: 'get',
                url: `${url}/api/v1/features/export`,
                headers: { 'Authorization': `Basic ${auth}` }
            });

            const allFlags = response.data.flags;
            const myFlag = allFlags.find(f => f.id === flagId);

            if (!myFlag) {
                return req.error(404, `Flag '${flagId}' not found in the instance.`);
            }

            return JSON.stringify({
                name: myFlag.id,
                additionalProperties: myFlag.metadata || []
            });

        } catch (err) {
            return req.error(500, `Failed to get metadata: ${err.message}`);
        }
    });
};