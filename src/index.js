import app from './app.js';

const port = process.env.PORT || 2000;

app.listen(port, () => {
	console.log('The process is running at port,', port);
});
