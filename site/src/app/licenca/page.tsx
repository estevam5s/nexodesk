import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Licença',
  description: 'O NexoDesk é distribuído sob a licença MIT.',
  alternates: { canonical: '/licenca' },
};

const MIT = `MIT License

Copyright (c) 2026 NexoDesk

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

export default function Licenca() {
  return (
    <>
      <section className="page-hero"><div className="container"><h1>Licença</h1><p>O NexoDesk é gratuito e de código aberto, sob a licença MIT.</p></div></section>
      <article className="prose">
        <h2>Em português, de forma resumida</h2>
        <ul>
          <li>Você pode usar o NexoDesk de graça, em casa ou na empresa.</li>
          <li>Você pode copiar, modificar e distribuir o programa, inclusive versões suas.</li>
          <li>Ao distribuir, mantenha o aviso de copyright e o texto da licença.</li>
          <li>O software vem sem garantia.</li>
        </ul>
        <p>O resumo acima não substitui o texto oficial, que está em inglês:</p>
        <pre className="code" style={{ whiteSpace: 'pre-wrap' }}>{MIT}</pre>
      </article>
    </>
  );
}
