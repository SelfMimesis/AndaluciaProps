import Image from "next/image";
import type { CSSProperties } from "react";
import { ArrowUpRight, Box, ScanLine, Tag } from "lucide-react";
import {
  application,
  colors,
  contrast,
  identities,
  keys,
  pieces,
  resource,
  type Identity,
  type Plate,
} from "./content";
import { Mark, ObjectPhoto, SymbolArt } from "./marks";
import { Digital, Physical } from "./applications";
import { coverTitle } from "./glossary";
import { useLanguage } from "@/features/i18n/client";

function CoverTitle() {
  const [first, second] = coverTitle[useLanguage()];
  return (
    <h1 translate="no">
      {first}
      <br />
      <em>{second}</em>
    </h1>
  );
}

function Folio({ page, n }: { page: Plate; n: number }) {
  return (
    <div className="folio">
      <span>Andalucía Props</span>
      <span>{page.chapter}</span>
      <b translate="no">{String(n + 1).padStart(2, "0")}</b>
    </div>
  );
}
function Original() {
  return (
    <Image
      unoptimized
      loading="eager"
      width={2116}
      height={719}
      className="original"
      src={resource("original.png")}
      alt="Firma original con botijo rosa, letras violetas y descriptor de alquiler"
    />
  );
}
function Scales({ id }: { id: Identity }) {
  return (
    <div className={id === "firma" ? "sizes signature-sizes" : "sizes"}>
      {[16, 24, 48].map((px) => (
        <div key={px}>
          <span style={{ fontSize: px + "px", height: px + "px" }}>
            {id === "firma" ? <Mark id={id} /> : <SymbolArt id={id} />}
          </span>
          <small>{px} px</small>
        </div>
      ))}
    </div>
  );
}

export function Slide({
  page,
  n,
  selected,
}: {
  page: Plate;
  n: number;
  selected: Identity;
}) {
  const id = page.identity ?? selected,
    brand = identities[id],
    type = page.kind;
  const index = keys.indexOf(id);
  const sample = pieces[index],
    obj = <ObjectPhoto id={sample.id} alt={sample.name} />;
  const style = {
    "--ink": brand.ink,
    "--stock": brand.ground,
    "--accent": brand.accent,
    "--typeface": `var(--book-serif), ${brand.type}, serif`,
  } as CSSProperties;
  return (
    <section className={"slide " + type} style={style} aria-label={page.title}>
      <div className="sheet-inner">
        <Folio page={page} n={n} />
        {type === "cover" && (
          <div className="cover-grid">
            <div className="cover-copy">
              <div className="rubric">
                Andalucía Props
                <br />
                Utrera, Sevilla
              </div>
              <CoverTitle />
              <p>Del rótulo del almacén a la etiqueta de una pieza.</p>
            </div>
            <div className="cover-object">
              <ObjectPhoto id="26313" alt="Sillón victoriano del archivo" />
              <small>
                <span>Inventario</span>
                <code>BUTACA-0003</code>
              </small>
            </div>
          </div>
        )}
        {type === "brief" && (
          <div className="split photo-intro">
            <div>
              <h2>{page.title}</h2>
              <p>
                En Utrera, Andalucía Props alquila mobiliario y objetos de
                ambientación para producciones audiovisuales, teatro y eventos.
              </p>
              <p>
                Atrecistas, decoradores y equipos de arte necesitan reconocer
                una pieza, compartir su referencia y acordar la recogida con el
                almacén.
              </p>
            </div>
            <Image
              unoptimized
              loading="eager"
              width={1000}
              height={700}
              className="bleed"
              src="/editorial/props.webp"
              alt="Objetos y mobiliario junto al equipo de una producción"
            />
          </div>
        )}
        {type === "origin" && (
          <>
            <h2>{page.title}</h2>
            <div className="original-field">
              <Original />
            </div>
            <div className="bottom-note">
              <strong>Cabecera original de WordPress</strong>
              <p>
                El botijo, las dos líneas de mayúsculas y el descriptor forman
                una sola imagen. Al reducirla, el texto inferior pierde lectura
                antes que el símbolo.
              </p>
            </div>
          </>
        )}
        {type === "strategy" && (
          <>
            <h2>{page.title}</h2>
            <div className="strategy-grid">
              {[
                [
                  "Reconocer",
                  "Un solo vistazo",
                  "Conservar la relación entre el nombre y el botijo desde la fachada hasta una pestaña de navegador.",
                  "26596",
                ],
                [
                  "Encontrar",
                  "Una pieza concreta",
                  "Dar prioridad a la foto, el material y la referencia cuando el equipo de arte compara opciones.",
                  "26604",
                ],
                [
                  "Entregar",
                  "Una referencia común",
                  "Mantener el mismo código al pasar de la ficha al presupuesto y al bulto que sale del almacén.",
                  "26606",
                ],
              ].map(([k, t, d, p], i) => (
                <div key={k}>
                  <ObjectPhoto id={p} />
                  <small>
                    0{i + 1} / {k}
                  </small>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </div>
              ))}
            </div>
          </>
        )}
        {type === "signature" && (
          <>
            <div className="chapter-head">
              <span>Estudio 0{index + 1}</span>
              <h2>{brand.name}</h2>
            </div>
            <div className="mastermark">
              <Mark id={id} />
            </div>
            <div className="bottom-note">
              <h3>{brand.concept}</h3>
              <p>{brand.detail}</p>
            </div>
          </>
        )}
        {type === "proof" && (
          <>
            <h2>{page.title}</h2>
            <div className="proof-grid">
              <div className="proof-light">
                <Mark id={id} />
                <small>Sobre papel</small>
              </div>
              <div className="proof-dark">
                <Mark id={id} stack />
                <small>
                  {id === "firma"
                    ? "Firma en negativo"
                    : "Composición vertical de estudio"}
                </small>
              </div>
            </div>
            <div className="proof-base">
              <div>
                <small>Original</small>
                <Original />
              </div>
              <div>
                <small>Reducción en pantalla</small>
                <Scales id={id} />
              </div>
              <div className="favicon">
                <Image
                  unoptimized
                  loading="eager"
                  width={64}
                  height={64}
                  src="/icon.svg"
                  alt="Favicon actual"
                />
                <p>{brand.test}</p>
                <small>Favicon común de la web</small>
              </div>
            </div>
          </>
        )}
        {type === "system" && (
          <>
            <h2>{page.title}</h2>
            <div className="type-grid">
              <div>
                <small>Junicode · Redonda y cursiva</small>
                <div className="specimen">
                  Almacén
                  <br />
                  <em>de atrezo</em>
                </div>
                <p>Manrope para nombres, filtros y referencias.</p>
                <code>{sample.ref}</code>
              </div>
              <div>
                <div className="swatches">
                  {Object.entries(colors).map(([key, col]) => (
                    <div key={key} style={{ background: col }}>
                      <code
                        style={{
                          color:
                            Number(contrast(col, "#101a14")) >= 4.5
                              ? "#101a14"
                              : "#ffffff",
                        }}
                      >
                        {col}
                      </code>
                    </div>
                  ))}
                </div>
                <h3>Contraste de texto</h3>
                <p>
                  <code>{contrast(brand.ink, brand.ground)} ∶ 1</code> para{" "}
                  {brand.ink} sobre {brand.ground}. Supera 4,5 ∶ 1 para texto
                  corriente.
                </p>
                <div className="glyphs">
                  <Tag />
                  <Box />
                  <ScanLine />
                </div>
                <small>Etiqueta, bulto y lectura de referencia</small>
              </div>
            </div>
          </>
        )}
        {type === "photo" && (
          <>
            <div className="editorial-grid">
              <div className="object-field">
                {obj}
                <code>{sample.ref}</code>
              </div>
              <div className="editorial-copy">
                <Mark id={id} />
                <h2>{sample.name}</h2>
                <p>{sample.material}</p>
                <div className="repeat" aria-hidden="true">
                  {Array.from({ length: 6 }, (_, i) => (
                    <span key={i}>
                      {id === "firma" ? <i>props.</i> : <SymbolArt id={id} />}
                    </span>
                  ))}
                </div>
                <small>Ensayo editorial y repetición de la figura</small>
              </div>
            </div>
            <div className="bottom-note">
              <b>Fotografía de catálogo</b>
              <p>
                La pieza se muestra completa sobre un fondo claro. El detalle
                del material y la referencia quedan fuera de la imagen.
              </p>
            </div>
          </>
        )}
        {application(page) && (
          <>
            <div className="app-title">
              <h2>{page.title}</h2>
              <small>{brand.name}</small>
            </div>
            {page.chapter.startsWith("06") ? (
              <Physical id={id} kind={type} />
            ) : (
              <Digital id={id} kind={type} />
            )}
            <div className="app-note">
              {page.chapter.startsWith("06")
                ? "Aplicación conceptual · Pendiente de prueba física"
                : "Simulación de interfaz · Datos de demostración"}
            </div>
          </>
        )}
        {type === "compare" && (
          <>
            <h2>{page.title}</h2>
            <div className="compare-grid">
              {keys.map((k) => (
                <div key={k}>
                  <div className="compare-mark">
                    <Mark id={k} />
                  </div>
                  <h3>{identities[k].name}</h3>
                  <p>{identities[k].use}.</p>
                  <small>{identities[k].caution}</small>
                </div>
              ))}
            </div>
            <p className="compare-note">
              Para el equipo de arte, la firma identifica al proveedor. En
              almacén, la silueta puede repetirse en poco espacio. La
              ilustración y el contorno admiten más distancia entre la marca y
              la información técnica.
            </p>
          </>
        )}
        {type === "decision" && (
          <div className="split decision-grid">
            <div>
              <h2>{page.title}</h2>
              <p>
                Proponemos conservar la silueta en cabecera y etiquetas, la
                firma en documentos y el trazo blanco en cierres. El botijo
                ilustrado puede acompañar las publicaciones con más espacio.
              </p>
              <ol>
                <li>Elegir la firma principal y los usos de cada variante.</li>
                <li>
                  Imprimir una etiqueta a tamaño real y probar el bordado y el
                  vinilo.
                </li>
                <li>
                  Aprobar color, tamaño mínimo y originales de producción.
                </li>
              </ol>
            </div>
            <div className="closing-art">
              <SymbolArt id="linea" />
              <span>
                Andalucía Props <ArrowUpRight />
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
