const cron = require('node-cron');
const { expireReservations } = require('../services/reservation');

cron.schedule('* * * * *', async () => {
   console.log('⏰ CRON RUNNING...', new Date());
   try {
      const count = await expireReservations();
      console.log(`Expired ${count} reservations`);
   } catch (err) {
      console.error(err.message);
   }
}, {
   timezone: "Asia/Ho_Chi_Minh"
});