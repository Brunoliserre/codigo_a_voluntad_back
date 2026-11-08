// Se carga antes de cada archivo de test (jest.config.js -> setupFiles)
process.env.JWT_SECRET ??= 'secreto-solo-para-tests';
