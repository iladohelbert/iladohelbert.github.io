const mapImage = document.querySelector('[usemap]');
const areas = Array.from(document.querySelectorAll('map area'), area => ({
  area,
  coordinates: area.coords.split(',').map(Number)
}));

function resizeHotspots() {
  const { width, height } = mapImage.getBoundingClientRect();
  const horizontalScale = width / 810;
  const verticalScale = height / 484;
  for (const { area, coordinates } of areas) {
    area.coords = coordinates.map((value, index) => {
      const scale = area.shape === 'circle' && index === 2
        ? Math.min(horizontalScale, verticalScale)
        : index % 2 === 0 ? horizontalScale : verticalScale;
      return Math.round(value * scale);
    }).join(',');
  }
}

resizeHotspots();
window.addEventListener('resize', resizeHotspots);
mapImage.addEventListener('load', resizeHotspots);
