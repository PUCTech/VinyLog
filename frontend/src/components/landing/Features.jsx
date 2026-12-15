import './Features.css'

const recursos = [
  {
    id: 1,
    titulo: 'Catálogo completo',
    texto: 'Artista, álbum, ano, gravadora, formato e muito mais.',
  },
  {
    id: 2,
    titulo: 'Estrelas',
    texto: 'Dê de 1 a 5 estrelas para cada item da sua coleção.',
  },
  {
    id: 3,
    titulo: 'Resenhas',
    texto: 'Escreva o que aquele álbum significa pra você.',
  },
  {
    id: 4,
    titulo: 'Discos & CDs',
    texto: 'Vinil e CD: cada cópia da sua coleção merece um registro à altura.',
  },
]

function Features() {
  return (
    <section className="features" id="recursos">
      <h2>Tudo sobre cada disco.</h2>

      <div className="features-grid">
        {recursos.map((item) => (
          <div key={item.id} className="feature-card">
            <h3>{item.titulo}</h3>
            <p>{item.texto}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

export default Features