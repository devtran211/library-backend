var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
//var logger = require('morgan');
const cors = require("cors");

var authRouter = require('./routes/auth');
const userRouter = require("./routes/user");
var categoryRouter = require('./routes/category');
var bookRouter = require('./routes/book');
var borrowRouter = require('./routes/borrow');
var returnRouter = require('./routes/return');
const reservationRouter = require('./routes/reservation');

var app = express();

var mongoose = require("mongoose");
//var uri = "mongodb+srv://cuongtranmongo:fHRny7q9u4wN9iAE@toystore.cqorbge.mongodb.net/ToyStore";
var uri = "mongodb://localhost:27017/library";
mongoose.set('strictQuery', true); 

mongoose.connect(uri)
.then(() => console.log ("Connect to DB succeed !"))
.catch((err) => console.log (err));

//app.use(logger('dev'));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/auth', authRouter);
app.use("/users", userRouter);
app.use('/api/categories', categoryRouter);
app.use('/api/book', bookRouter);
app.use('/api/borrow', borrowRouter);
app.use('/api/return', returnRouter);
app.use('/api/reservations', reservationRouter);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
});

// app.listen(process.env.PORT || 3001);
app.listen(3000, () => {
    console.log("Server is running on http://localhost:3000");
    require('./cron/reservation');
  });


  
module.exports = app;