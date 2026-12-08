// Prepara e envia arquivos: compressão no navegador, poster do vídeo e
// upload com barra de progresso (o supabase-js não informa progresso).
import { LIMITE_ARQUIVO } from './formato.js';

const EXTENSOES = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'video/mp4': 'mp4', 'video/webm': 'webm' };
export const novoCaminho = (projetoId, tipo) => `${projetoId}/${crypto.randomUUID()}.${EXTENSOES[tipo]}`;

const paraBlob = (canvas, tipo, qualidade) => new Promise((ok) => canvas.toBlob(ok, tipo, qualidade));

function desenhar(fonte, largura, altura, maximo) {
  const escala = Math.min(1, maximo / Math.max(largura, altura));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(largura * escala));
  canvas.height = Math.max(1, Math.round(altura * escala));
  canvas.getContext('2d').drawImage(fonte, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function comprimirImagem(arquivo) {
  const bitmap = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  const canvas = desenhar(bitmap, bitmap.width, bitmap.height, 1920);
  bitmap.close();
  let blob = await paraBlob(canvas, 'image/webp', 0.82);
  // Alguns navegadores não geram WebP e devolvem PNG: aí JPEG sai menor (exceto se havia transparência).
  if (blob.type !== 'image/webp' && arquivo.type !== 'image/png') blob = await paraBlob(canvas, 'image/jpeg', 0.85);
  const menor = blob.size < arquivo.size ? blob : arquivo;
  if (menor.size > LIMITE_ARQUIVO) throw new Error('adm.erro.imagemGrande');
  return menor;
}

// Primeiro quadro do vídeo como imagem de capa. Se não der, segue sem poster.
export function posterDoVideo(arquivo) {
  return new Promise((resolver) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(arquivo);
    const fim = (blob) => {
      clearTimeout(prazo);
      URL.revokeObjectURL(url);
      resolver(blob);
    };
    const prazo = setTimeout(() => fim(null), 8000);
    video.muted = true;
    video.preload = 'auto';
    video.addEventListener('loadeddata', () => { video.currentTime = Math.min(0.5, (video.duration || 1) / 2); });
    video.addEventListener('seeked', async () => {
      const blob = await paraBlob(desenhar(video, video.videoWidth, video.videoHeight, 1280), 'image/webp', 0.8);
      fim(blob?.type === 'image/webp' ? blob : null);
    });
    video.addEventListener('error', () => fim(null));
    video.src = url;
  });
}

export function enviarArquivo({ base, chave, token, caminho, blob, aoProgredir }) {
  return new Promise((resolver, rejeitar) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${base}/storage/v1/object/projetos/${caminho}`);
    xhr.setRequestHeader('apikey', chave);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('Content-Type', blob.type);
    xhr.setRequestHeader('Cache-Control', 'max-age=31536000'); // nome é único: pode guardar por 1 ano
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) aoProgredir?.(Math.round((e.loaded / e.total) * 100));
    });
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolver(caminho);
      let detalhe = `HTTP ${xhr.status}`;
      try { detalhe = JSON.parse(xhr.responseText).message || detalhe; } catch { /* resposta sem JSON */ }
      return rejeitar(new Error(detalhe));
    });
    xhr.addEventListener('error', () => rejeitar(new Error('rede indisponível')));
    xhr.send(blob);
  });
}
