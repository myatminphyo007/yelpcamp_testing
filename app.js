if(process.env.NODE_ENV!="production"){
    require("dotenv").config();
}
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);



const mongoose = require("mongoose");
const path = require("path")
const express = require("express");
const methodOverride = require('method-override')
const ejsMate = require("ejs-mate")
const app = express();
const AppError = require("./error")
const campgroundRouter = require("./routers/campground")
const passport = require("passport")
const localStrategy = require("passport-local")
const User = require('./models/users');
const userRoute = require("./routers/users")
const session = require("express-session")
const flash = require("connect-flash")

const { cloudinary, storage } = require("./cloudinary/index")
const multer = require("multer")
const upload = multer({ storage })
const dburl = process.env.DB_URL || 'mongodb://127.0.0.1:27017/yelpcamp'
mongoose.connect(dburl)
    .then(() => {
        console.log("Connected db");
    })
    .catch(err => {
        console.log(err);
    });

const catchAsync = (fn) => {
    return function (req, res, next) {
        fn(req, res, next).catch(next);
    }
}

const { isLoggedIn, isAuthor } = require("./middleware")
const { Campground, Review } = require("./models/camp");
const { stat } = require("fs");

app.engine("ejs", ejsMate)

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method'))
app.use(express.static(path.join(__dirname, "public")));

const {MongoStore} = require("connect-mongo");
const secret=process.env.SECRET || "notagoodsecret"
const store = MongoStore.create({
    mongoUrl: dburl,
    secret,
    touchAfter: 24 * 60 * 60
});

store.on("error", function(e) {
    console.log("Session Error", e); // log the actual error too!
});

const sessionConfig = {
    store,
    secret,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        expires: Date.now() + 1000 * 60 * 60 * 24 * 7,
        maxAge: 1000 * 60 * 60 * 24 * 7
    }
}
app.use(session(sessionConfig))
app.use(flash())


app.use(passport.initialize())
app.use(passport.session())

passport.use(new localStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser())
passport.deserializeUser(User.deserializeUser())

app.use((req, res, next) => {
    res.locals.currentUser = req.user;
    res.locals.success = req.flash("success")
    next()
})

// app.get("/fakeUser",async(req,res)=>{
//     const user=new User({email :"myat@gmail.com",username:"myat"})
//     const newUser=await User.register(user,"monkey")
//     res.send(newUser)
// })

// app.get("/",async(req,res)=>{
//     const campgrounds=await Campground.find({})
//     res.render("home",{campgrounds})
// })

// app.get("/campgrounds",async(req,res)=>{
//     const campgrounds=await Campground.find({})

//     res.render("campgrounds/index",{campgrounds})
// })



// app.get("/campgrounds/create",(req,res)=>{
//     res.render("campgrounds/create")
// })

// //create
// app.get("/campgrounds/show/:id",async(req,res)=>{
//     const {id}=req.params;
//     const campground=await Campground.findById(id).populate("reviews");
//     res.render("campgrounds/show",{campground})
// })


// app.post("/campgrounds",catchAsync(async(req,res,next)=>{
//         if(!req.body.campground.title){
//             throw new AppError("No Title",404)
//         }
//         const campground= new Campground(req.body.campground);
//         await campground.save()
//         res.redirect("/campgrounds")

// }))

// //reviews
// app.post("/campgrounds/:id/reviews", async (req, res) => {

//     const { id } = req.params;

//     const review = new Review(req.body.review);

//     const campground = await Campground.findById(id);

//     campground.reviews.push(review);

//     await review.save();
//     await campground.save();

//     res.redirect(`/campgrounds/show/${id}`);
// });

// app.delete("/campgrounds/:campId/reviews/:reviewId",async(req,res)=>{
//     const {campId,reviewId}=req.params
//     const campground=await Campground.findById(campId)

//     campground.reviews.pull(reviewId)
//     await campground.save()
//     await Review.findByIdAndDelete(reviewId)
//     res.redirect(`/campgrounds/show/${campId}`);
// })

//campground router
app.use("/", campgroundRouter)
app.use("/", userRoute)

//edit
app.get("/campgrounds/edit/:id", isLoggedIn, isAuthor, async (req, res) => {

    const { id } = req.params;
    const campground = await Campground.findById(id);
    if (!campground) {
        req.flash("success", "No Cmapground")
        return res.redirect(`/campgrounds`)
    }

    res.render("campgrounds/edit", { campground })
})
//edit post
app.put("/campgrounds/show/:id", isAuthor, upload.array("image"), async (req, res) => {
    const { id } = req.params;
    const campground = await Campground.findById(id);
    if (!campground.author.equals(req.user._id)) {
        req.flash("success", "You ar not the owner of post")
        return res.redirect(`/campgrounds/show/${id}`)
    }
    const validcampground = await Campground.findByIdAndUpdate(id, req.body.campground);
    const imgs = req.files.map(f => ({ url: f.path, filename: f.filename }))
    validcampground.image.push(...imgs)
    if (req.body.deleteImages) {
        for(let filename of req.body.deleteImages){
            await cloudinary.uploader.destroy(filename)
        }
        await validcampground.updateOne({
            $pull: { image: { filename: { $in: req.body.deleteImages } } }
        });
    }

    await validcampground.save()
    res.redirect(`/campgrounds/show/${id}`)
})
//delete

app.delete("/campgrounds/:id", isAuthor, async (req, res) => {
    const { id } = req.params;
    const campground = await Campground.findById(id);
    await Review.deleteMany({
        _id: { $in: campground.reviews }
    })
    await Campground.findByIdAndDelete(id);
    res.redirect("/campgrounds")
})

app.use((req, res, next) => {
    next(new AppError("No Pages Found", 404));
});
app.use((err, req, res, next) => {
    const { status = 500, message = "Something went wrong" } = err;
    res.status(status).send(message);
})
app.listen(3000, () => {
    console.log("Connected Successfully");
})