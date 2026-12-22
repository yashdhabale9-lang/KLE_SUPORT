const{Telegraf}=require('telegraf')
const apicall = require('./gemini')
require('dotenv').config()
const bot = new Telegraf(process.env.BOTTOKEN)
bot.start((ctx)=>{
ctx.reply('hi , iam kle support bot ')

})
bot.command('location',(ctx)=>{
ctx.replyWithLocation(16.257988, 74.485015)
})
bot.on('text',async (ctx)=>{
    let response = await apicall(ctx.message.text);
    ctx.reply(response)
})
bot.catch((err)=>{
  console.error('Bot error:',err)
})

// Render sets RENDER_EXTERNAL_URL and PORT for web services.
// There we use a webhook (Render needs an open port); locally we use long polling.
const domain=process.env.RENDER_EXTERNAL_URL || process.env.WEBHOOK_DOMAIN
const launch= domain
  ? bot.launch({
      webhook:{
        domain,
        port:Number(process.env.PORT) || 3000,
        // answers Render's health checks and any other non-Telegram request
        cb:(req,res)=>{ res.statusCode=200; res.end('ok') },
      },
    })
  : bot.launch()

launch.catch((err)=>{
  console.error('Failed to start bot:',err)
  process.exit(1)
})
console.log(domain ? `bot is started (webhook on ${domain})` : 'bot is started (polling)')

process.once('SIGINT',()=>bot.stop('SIGINT'))
process.once('SIGTERM',()=>bot.stop('SIGTERM'))