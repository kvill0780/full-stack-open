require('dotenv').config()
const express = require('express')
const morgan = require('morgan')
const cors = require('cors')
const Person = require('./models/person')

const app = express()

app.use(express.json())
app.use(express.static('dist'))

morgan.token('body', (request, response) => {
    return JSON.stringify(request.body);
})
app.use(morgan(':method :url :status :res[content-length] - :response-time ms :body'))

app.get('/api/persons', (request, response) => {
    Person.find({}).then((persons) => {
        response.json(persons);
    })
})

app.get('/info', (request, response) => {
    Person.find({}).then(persons => {
        const info = `
            <p>PhoneBook has info for ${persons.length} people </p>
            <p>${new Date()}</p>
        `
        response.send(info)
    })
})

app.get('/api/persons/:id', (request, response, next) => {
    Person.findById(request.params.id)
        .then((person) => {
            response.json(person);
        })
        .catch(error => next(error));
})

app.delete('/api/persons/:id', (request, response, next) => {
    Person.findByIdAndDelete(request.params.id)
        .then(result => {
            response.status(204).end();
        })
        .catch(error => next(error));
})

app.post('/api/persons', (request, response, next) => {
    const { name, number } = request.body;
    if (!name || !number) {
        return response.status(400).json({
            error: 'an attribute is missing'
        });
    }

    const person = new Person({
        name,
        number,
    });

    person.save()
        .then(savedPerson => {
            response.json(savedPerson)
        })
        .catch(error => next(error));
})

app.put('/api/persons/:id', (request, response, next) => {
    const { name, number } = request.body;
    Person.findById(request.params.id)
        .then((person) => {
            if (!person) {
                return response.status(404).end()
            }

            person.name = name;
            person.number = number;

            return person.save().then(savedPerson => {
                console.log(savedPerson)
                response.json(savedPerson);
            })
        })
        .catch(error => next(error));
})

const unknownEndpoint = (request, response) => {
    response.status(404).send({ error: 'unknown endpoint' })
}

// handler of requests with unknown endpoint
app.use(unknownEndpoint)

const errorHandler = (error, request, response, next) => {
    console.log(error);

    if (error.name === 'CastError') {
        return response.status(400).json({error: 'malformatted id'});
    } else if (error.name === 'ValidationError') {
        return response.status(400).json({error: error.message});
    }

    next(error);
}
app.use(errorHandler)

const PORT = process.env.PORT
app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`)
})