declare module 'virtual:fotos-aprobadas' {
  const fotos: Record<string, { default: import('astro').ImageMetadata }>;
  export default fotos;
}
