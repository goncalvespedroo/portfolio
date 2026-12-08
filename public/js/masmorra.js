// Página 404: teste de sorte, DT 11. Passou, volta para a home.
import { iniciarIdioma, t } from '../script.js';
import { rolarD20, passouNoTeste } from './jogo.js';
import { semMovimento } from './dom.js';

const botao = document.getElementById('rolar');
const resultado = document.getElementById('resultado');
const dado = document.getElementById('dado-masmorra');
let ultimo = null; // { n, falha }

function escrever() {
  botao.textContent = t(ultimo ? '404.denovo' : '404.rolar');
  if (!ultimo) return;
  const chave = passouNoTeste(ultimo.n) ? '404.passou' : `404.falha${ultimo.falha}`;
  resultado.textContent = t(chave, { n: ultimo.n });
}

botao.addEventListener('click', () => {
  const parado = semMovimento();
  const n = rolarD20();
  botao.disabled = true;
  resultado.textContent = '';
  if (!parado) dado.classList.add('rolando');
  setTimeout(() => {
    dado.classList.remove('rolando');
    const passou = passouNoTeste(n);
    ultimo = { n, falha: 1 + Math.floor(Math.random() * 4) };
    escrever();
    botao.disabled = passou;
    if (passou) setTimeout(() => location.assign('/'), 2500);
    else botao.focus();
  }, parado ? 0 : 700);
});

document.addEventListener('idioma', escrever);
iniciarIdioma();
