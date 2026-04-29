    const mongoose = require('mongoose');
    const {Campground,Review} = require('../models/camp');
    const cities=require("./cities")
    const {descriptors,places}=require("./seedHelpers")
    require('dotenv').config();
    mongoose.connect(process.env.DB_URL || 'mongodb://127.0.0.1:27017/yelpcamp')
    .then(() => {
        console.log("Connected db");
    })
    .catch(err => {
        console.log(err);
    });

    const section=(arr)=>{
        return arr[Math.floor(Math.random()*arr.length)]
    }

    const seed = async () => {
        await Campground.deleteMany({})

        for(let i = 0; i < 50; i++){
            const rand = Math.floor(Math.random() * 1000)
            const price=Math.floor(Math.random() * 20)+10;
            const camp = new Campground({
                title: `${section(descriptors)} ${section(places)}`,
                location: `${cities[rand].city}, ${cities[rand].state}`,
                image : [{
                    url : "https://res.cloudinary.com/dgj6we2sa/image/upload/v1776546104/YelpCamp/gqldcv3aj0wbrje9c4qi.png",
                    filename : "YelpCamp/gqldcv3aj0wbrje9c4qi"
                }],
                author: "69d88c0d555ff00753f83163",
                price : price,
                description : "    Lorem ipsum dolor sit amet consectetur, adipisicing elit. Vero voluptate quia ipsa, illum distinctio ut optio praesentium odit commodi harum enim excepturi quas ipsum nobis repellat itaque quasi ratione doloribus!"
            })

            await camp.save();
        }

        console.log("Saved!");
    };

    seed().then(() => mongoose.connection.close());