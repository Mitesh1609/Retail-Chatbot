export const sendPushNotification = async (token, title, body, data = {}) => {
    try {
        const response = await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Accept-Encoding': 'gzip, deflate',
            },
            body: JSON.stringify({
                to: token,
                title,
                body,
                data,
                sound: 'default',
                priority: 'high',
            }),
        });
        const result = await response.json();
        console.log('Push sent:', result);
        return result;
    } catch (error) {
        console.error('Push error:', error);
    }
};