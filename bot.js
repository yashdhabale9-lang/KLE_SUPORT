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
bot.launch()
console.log("bot is satrted")
