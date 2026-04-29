const express = require("express")
const router = express.Router()
const User = require("../models/users")  // ✅ add require
const passport = require("passport")
const {storeReturn}=require("../middleware")
router.get("/register", (req, res) => {
    res.render("users/register")
})

router.post("/register", async (req, res) => {
    try {
        const { email, username, password } = req.body
        const user = new User({ email, username })
        const newUser = await User.register(user, password)
        req.login(newUser,(err)=>{
            if(err) return next(err)
            req.flash("success", "Successfully made new user")
            res.redirect("/campgrounds")
        })
        
    } catch (e) {
        req.flash("success", e.messgae)
        res.redirect("/register")
    }

})

router.get("/login", (req, res) => {
    res.render("users/login")
})

router.post("/login",storeReturn, passport.authenticate("local",{failureFlash:true,failureRedirect:"/login"}), async(req, res) => {
    const newRedirect = res.locals.ReturnTo || "/campgrounds"
    req.flash("success","Welcome Back")
    res.redirect(newRedirect)

})

router.get('/logout', (req, res, next) => {
    req.logout(function (err) {
        if (err) {
            return next(err);
        }
        req.flash('success', 'Goodbye!');
        res.redirect('/campgrounds');
    });
}); 

module.exports = router