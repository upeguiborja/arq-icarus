import { aParametros, hrefBusqueda, leerBusqueda, parametrosDesdeEnlace } from './busqueda';

describe('leerBusqueda', () => {
  it('requiere país y ciudad', () => {
    expect(leerBusqueda(new URLSearchParams('pais=Colombia'))).toBeNull();
    expect(leerBusqueda(new URLSearchParams('pais=%20&ciudad=Medell%C3%ADn'))).toBeNull();
  });

  it('usa página 0 y tamaño 10 por defecto, e ignora valores inválidos', () => {
    expect(leerBusqueda(new URLSearchParams('pais=Colombia&ciudad=Medellín&page=-3&size=abc'))).toEqual({
      pais: 'Colombia',
      ciudad: 'Medellín',
      page: 0,
      size: 10,
    });
  });
});

describe('aParametros', () => {
  it('omite los valores por defecto para que las URLs compartidas sean cortas', () => {
    expect(aParametros({ pais: 'Colombia', ciudad: 'Medellín', page: 0, size: 10 }).toString()).toBe(
      'pais=Colombia&ciudad=Medell%C3%ADn',
    );
    expect(aParametros({ pais: 'Colombia', ciudad: 'Medellín', page: 2, size: 20 }).toString()).toBe(
      'pais=Colombia&ciudad=Medell%C3%ADn&page=2&size=20',
    );
  });
});

describe('hrefBusqueda', () => {
  it('arma la consulta inicial de la API con todos los parámetros', () => {
    expect(hrefBusqueda({ pais: 'Colombia', ciudad: 'Medellín', page: 1, size: 5 })).toBe(
      '/api/v1/clima?pais=Colombia&ciudad=Medell%C3%ADn&page=1&size=5',
    );
  });
});

describe('parametrosDesdeEnlace', () => {
  it('copia a la URL de la app los parámetros del enlace HAL', () => {
    const href = 'http://app:8080/api/v1/clima?pais=Colombia&ciudad=Medell%C3%ADn&page=2&size=10';
    expect(parametrosDesdeEnlace(href).toString()).toBe('pais=Colombia&ciudad=Medell%C3%ADn&page=2');
  });
});
