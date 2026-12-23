import Image from "next/image";
import {
  ArrowUpRight,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  UserRound,
  Package,
  CalendarDays,
} from "lucide-react";
import { Mark, ObjectPhoto } from "./marks";
import { pieces, resource, type Identity, type PageKind } from "./content";

function Drawing({ kind }: { kind: "facade" | "crate" | "shirt" | "van" }) {
  return (
    <svg
      aria-hidden="true"
      className="drawing"
      viewBox="0 0 480 300"
      preserveAspectRatio="xMidYMid meet"
    >
      {kind === "facade" && (
        <>
          <path fill="#d2c8b7" d="M0 220h480v80H0z" />
          <path
            fill="#e1d8c6"
            stroke="#7d796c"
            d="M15 102 242 63l221 32v130H15z"
          />
          <path
            d="M26 112 243 77l209 29M15 116h448"
            fill="none"
            stroke="#777969"
          />
          <rect x="44" y="146" width="90" height="80" fill="#616e63" />
          <rect x="155" y="146" width="210" height="80" fill="#899184" />
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M156 ${147 + i * 9}h208`} stroke="#677164" />
          ))}
          <path d="M379 145h55v80h-55z" fill="#35443b" />
          <path
            d="M0 227h480M0 252l116-26m180 0 96 74"
            stroke="#a9a290"
            fill="none"
          />
        </>
      )}
      {kind === "crate" && (
        <>
          <path
            d="m75 92 253-33 86 43-258 43z"
            fill="#d4b28a"
            stroke="#967857"
          />
          <path d="m75 92 81 53v102l-81-59z" fill="#a4825f" />
          <path d="m156 145 258-43v105l-258 40z" fill="#c6a37a" />
          <path
            d="m232 71 80 46-17 3-81-47zM296 120v106l17-3V117z"
            fill="#e1ceac"
          />
          <path
            d="m156 244 258-40m-339-28 81 58"
            stroke="#947658"
            fill="none"
          />
        </>
      )}
      {kind === "shirt" && (
        <>
          <path
            d="m150 50 52-14q37 28 76 0l53 14 74 61-45 54-39-29 6 130H153l6-130-39 29-45-54z"
            fill="#516556"
            stroke="#314839"
            strokeWidth="2"
          />
          <path
            d="M200 37q38 72 80 0M157 253h166m-233-144 38 39m229 1 36-42"
            stroke="#859486"
            fill="none"
            strokeWidth="3"
          />
        </>
      )}
      {kind === "van" && (
        <>
          <path d="M26 201h430" stroke="#9e9c8a" />
          <path
            d="M44 184v-69q0-17 21-18h237q13 0 28 12l54 45 37 10q14 6 14 22v8H44z"
            fill="#ded8c4"
            stroke="#757e72"
            strokeWidth="2"
          />
          <path d="M301 110h16l49 41h-67z" fill="#607367" />
          <path
            d="M277 107v76M63 170h202m26 17h116"
            stroke="#a7ac9a"
            fill="none"
          />
          {[107, 362].map((x) => (
            <g key={x}>
              <circle cx={x} cy="191" r="23" fill="#293b32" />
              <circle cx={x} cy="191" r="11" fill="#939887" />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

function Caption({ name, text }: { name: string; text: string }) {
  return (
    <figcaption>
      <strong>{name}</strong>
      <span>{text}</span>
    </figcaption>
  );
}
function Qr() {
  return (
    <Image
      unoptimized
      loading="eager"
      width={64}
      height={64}
      src={resource("qr.svg")}
      className="qr"
      alt="Código QR de demostración para BUTACA-0003"
    />
  );
}
export function Physical({ kind, id }: { kind: PageKind; id: Identity }) {
  if (kind === "facade")
    return (
      <div className="mock-grid architecture">
        <figure>
          <div className="mock building">
            <Drawing kind="facade" />
            <div className="facade-sign">
              <Mark id={id} />
            </div>
          </div>
          <Caption
            name="Fachada"
            text="Ensayo de escala sobre un alzado de estudio."
          />
        </figure>
        <figure>
          <div className="mock sign-wall">
            <div className="wayfinding">
              <Mark id={id} />
              <hr />
              <b>Recogidas</b>
              <ArrowUpRight />
            </div>
          </div>
          <Caption
            name="Cartelería interior"
            text="La dirección se distingue antes que la firma."
          />
        </figure>
      </div>
    );
  if (kind === "packing")
    return (
      <div className="mock-grid packing">
        <figure>
          <div className="mock crate">
            <Drawing kind="crate" />
            <div className="crate-stamp">
              <Mark id={id} />
            </div>
          </div>
          <Caption
            name="Caja de transporte"
            text="Marca lateral y banda de cierre."
          />
        </figure>
        <figure>
          <div className="mock tags">
            <div className="hangtag">
              <i />
              <Mark id={id} />
              <hr />
              <b>Butaca</b>
              <code>BUTACA-0003</code>
            </div>
            <div className="scan">
              <Qr />
              <code>BUTACA-0003</code>
            </div>
          </div>
          <Caption
            name="Etiqueta y adhesivo de inventario"
            text="El QR de muestra contiene la referencia de la pieza."
          />
        </figure>
      </div>
    );
  if (kind === "paper")
    return (
      <div className="mock-grid triple">
        {["Albarán", "Presupuesto", "Tarjeta de visita"].map((name, i) => (
          <figure key={name}>
            <div className={"mock stationery sheet" + i}>
              <div className="sheet">
                <Mark id={id} />
                <hr />
                {i === 2 ? (
                  <>
                    <b>Almacén</b>
                    <small>Utrera, Sevilla</small>
                  </>
                ) : (
                  <>
                    <h3>{name}</h3>
                    <small>Ejemplar de muestra</small>
                    <p>
                      Referencia <br />
                      <code>BUTACA-0003</code>
                    </p>
                    <p>
                      {i === 0
                        ? "Recogida y devolución"
                        : "Alquiler de mobiliario"}
                    </p>
                    <div className="write-lines" />
                  </>
                )}
              </div>
            </div>
            <Caption
              name={name}
              text={
                [
                  "Espacio para verificar la entrega.",
                  "La referencia acompaña al concepto.",
                  "Una cara para la firma y la ubicación.",
                ][i]
              }
            />
          </figure>
        ))}
      </div>
    );
  return (
    <div className="mock-grid triple">
      <figure>
        <div className="mock garment">
          <Drawing kind="shirt" />
          <span className="shirt-mark">
            <Mark id={id} />
          </span>
        </div>
        <Caption
          name="Ropa de trabajo"
          text="Probar la marca a tamaño de pecho."
        />
      </figure>
      <figure>
        <div className="mock vehicle">
          <Drawing kind="van" />
          <span className="van-mark">
            <Mark id={id} />
          </span>
        </div>
        <Caption
          name="Vehículo"
          text="Rotulación en el paño continuo de la puerta."
        />
      </figure>
      <figure>
        <div className="mock social">
          <div className="post">
            <Mark id={id} />
            <ObjectPhoto id="26604" />
            <b>Mimbre trenzado</b>
            <code>RECURSOS-0173</code>
          </div>
        </div>
        <Caption
          name="Publicación social"
          text="La textura del objeto abre la publicación."
        />
      </figure>
    </div>
  );
}

function MiniHeader({ id }: { id: Identity }) {
  return (
    <div className="web-head">
      <Mark id={id} />
      <span>Catálogo</span>
      <ShoppingBag />
    </div>
  );
}
function Results() {
  return (
    <div className="results">
      {pieces.slice(0, 3).map((p) => (
        <div key={p.id}>
          <ObjectPhoto id={p.id} />
          <small>{p.name}</small>
        </div>
      ))}
    </div>
  );
}
export function Digital({ kind, id }: { kind: PageKind; id: Identity }) {
  const header = <MiniHeader id={id} />;
  return (
    <div className="mock-grid web-pair">
      {kind === "browse" ? (
        <>
          <figure>
            <div className="web">
              {header}
              <div className="web-hero">
                <span>
                  Objetos con
                  <br />
                  <em>historia</em>
                </span>
              </div>
            </div>
            <Caption
              name="Portada"
              text="La firma acompaña el acceso al catálogo."
            />
          </figure>
          <figure>
            <div className="web">
              {header}
              <h3>Catálogo</h3>
              <div className="searchbox">
                <Search /> Buscar por nombre o referencia
              </div>
              <div className="filterline">
                <SlidersHorizontal /> Categorías　 Color　 Material
              </div>
              <Results />
            </div>
            <Caption
              name="Catálogo, buscador y filtros"
              text="Las fotos ocupan el mismo espacio en las cuatro versiones."
            />
          </figure>
        </>
      ) : kind === "detail" ? (
        <>
          <figure>
            <div className="web">
              {header}
              <div className="product-demo">
                <ObjectPhoto id="26313" />
                <div>
                  <code>BUTACA-0003</code>
                  <h3>Sillón victoriano</h3>
                  <small>Madera, rejilla y tapizado</small>
                  <b className="web-cta">Añadir a mi selección</b>
                </div>
              </div>
            </div>
            <Caption
              name="Ficha de producto"
              text="Una foto completa y una referencia legible."
            />
          </figure>
          <figure>
            <div className="phone">
              {header}
              <h3>Mi selección</h3>
              <ObjectPhoto id="26313" />
              <small>Sillón victoriano</small>
              <div className="field-pair">Recogida　 /　 Devolución</div>
              <b className="web-cta">Solicitar presupuesto</b>
            </div>
            <Caption
              name="Solicitud desde el móvil"
              text="La solicitud pasa al almacén para confirmar disponibilidad."
            />
          </figure>
        </>
      ) : (
        <>
          <figure>
            <div className="web">
              {header}
              <div className="ui-body">
                <UserRound />
                <h3>Mi cuenta</h3>
                <h4>Mis solicitudes</h4>
                <hr />
                <p>Selección de muestra</p>
                <small>Pendiente de revisión</small>
              </div>
            </div>
            <Caption
              name="Cuenta de usuario"
              text="El estado de la solicitud se lee junto a su nombre."
            />
          </figure>
          <figure>
            <div className="web admin-demo">
              {header}
              <div className="ui-body">
                <Package />
                <h3>Panel del almacén</h3>
                <h4>
                  <CalendarDays /> Calendario
                </h4>
                <hr />
                <p>Recogida　 /　 Selección de muestra</p>
                <small>Devolución pendiente de acordar</small>
              </div>
            </div>
            <Caption
              name="Administración"
              text="Vista aislada con una solicitud ficticia y sin datos personales."
            />
          </figure>
        </>
      )}
    </div>
  );
}
