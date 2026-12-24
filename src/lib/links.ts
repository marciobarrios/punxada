import type { VaccineId } from "./types";

const SANIDAD = "https://www.sanidad.gob.es/areas/sanidadExterior/laSaludTambienViaja/";
const DOCS = `${SANIDAD}consejosSanitarios/docs/`;

/** The Ministry of Health's leaflet on each vaccine. There is none for flu. */
export const LEAFLETS: Partial<Record<VaccineId | "yellowFever", string>> = {
  tetanus: `${DOCS}2023_Tetanos-Difteria_ULT_vf.pdf`,
  hepatitisA: `${DOCS}2023_HepatitisA_ULT_vf.pdf`,
  hepatitisB: `${DOCS}2023_HEPATITISB_ULT_vf.pdf`,
  typhoid: `${DOCS}2023_FiebreTifoidea_ULT_vf.pdf`,
  polio: `${DOCS}2023_Poliomielitis_ULT_vf.pdf`,
  meningitis: `${DOCS}2023_EnfermedadMeningococica_ULT_vf.pdf`,
  cholera: `${DOCS}2023_ColeraULT_vf.pdf`,
  rabies: `${DOCS}2023_RABIA_ULT_vf.pdf`,
  japaneseEncephalitis: `${DOCS}2023_EncefalitisJaponesa_ULT_vf.pdf`,
  tickEncephalitis: `${DOCS}2023_EncefalitisCentroeuropea_ULT_vf.pdf`,
  yellowFever: `${DOCS}2023_FiebreAmarilla_ULT_vf.pdf`,
};

export const SOURCES = {
  sisaex: "https://sisaex-vac-cita.mscbs.gob.es/sanitarios/consejos/inicioAction.do",
  list: `${DOCS}Listado_de_paises_2023.pdf`,
  malariaChapter: `${DOCS}CAPITULO-7.pdf`,
  maec: "https://www.exteriores.gob.es/es/ServiciosAlCiudadano/Paginas/Recomendaciones-de-viaje.aspx",
  centres: `${SANIDAD}centrosVacunacionInternacional/centrosvacu.htm`,
  who: "https://www.who.int/data/gho/data/indicators/indicator-details/GHO/status-of-indigenous-malaria-cases",
  cdc: "https://wwwnc.cdc.gov/travel/destinations/list",
} as const;
