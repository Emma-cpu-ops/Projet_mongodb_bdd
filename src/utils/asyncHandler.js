/**
 * Enveloppe les contrôleurs asynchrones afin de transmettre toute erreur
 * au middleware Express errorHandler sans multiplier les blocs try/catch.
 */
function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
