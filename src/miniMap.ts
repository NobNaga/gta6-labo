import 'leaflet/dist/leaflet.css';
import './styles/map.css';
import { setupMap, type MapData } from './mapClient';

export function mount(root:HTMLElement,data:MapData) {
  return setupMap(root,data);
}
