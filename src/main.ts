
const app = document.getElementById('app');
if (!(app instanceof HTMLElement)) {
  throw new Error('Brak elementu #app w index.html');
}

app.textContent = 'Quiz wiedzy — szkielet gotowy.';