export const NOMBRE_COOKIE = 'token';

const HORAS_POR_DEFECTO = 1;
export const duracionTokenSegundos = () =>
  Number(process.env.JWT_DURACION_HORAS || HORAS_POR_DEFECTO) * 60 * 60;

export const jwtSecret = () => {
  const secreto = process.env.JWT_SECRET;
  if (!secreto) throw new Error('Falta la variable de entorno JWT_SECRET');
  return secreto;
};

// httpOnly: JavaScript no la puede leer (un XSS no la roba).
// secure: solo viaja por HTTPS; en desarrollo, con localhost, queda desactivada.
// sameSite lax: no se manda en requests iniciadas por otros sitios (ayuda contra CSRF).
// Express 5: clearCookie ignora maxAge, así que se reusan las mismas opciones para borrarla.
export const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  maxAge: duracionTokenSegundos() * 1000,
});
