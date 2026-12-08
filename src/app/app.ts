import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderV2 } from './components/header-v2/header-v2';
import { Footer } from './components/footer/footer';

@Component({
  imports: [
    RouterOutlet,
    HeaderV2, // remplace Header (toujours présent dans components/header, pour comparaison)
    Footer
],
  selector: 'cam-root',
  styleUrl: './app.scss', 
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('angulacte');
} 
