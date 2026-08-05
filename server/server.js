const express = require('express');
const { engine } = require('express-handlebars')

const app = express();


const port = process.env.PORT || 3000;

app.engine('handlebars', engine({
    defaultLayout: 'main',
}))

app.use(express.static(__dirname + '/public'))

app.set('view engine', 'handlebars')

app.get('/', (req, res) => res.render('login'))

//custom 404 page 
app.use((req, res) => {
    res.status(404)
    res.render('404')
})

//custom 500 page
app.use((err, req, res, next) => {
    console.error(err.stack)
    res.status(500)
    res.render('500')
})

app.listen(port, () => console.log(
    `Express started on http://localhost:${port}` +
    'press Ctrl+C to terminate.'
))

