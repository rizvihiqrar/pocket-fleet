import { parseLensText, describeGuess, colourNote } from '../src/lib/lens';

describe('parseLensText', () => {
  it('silver 1989 Toyota Corolla', () => {
    expect(parseLensText('silver 1989 Toyota Corolla')).toMatchObject({ colour: 'Silver', modelYear: '1989', make: 'Toyota', model: 'Corolla', vehicleType: 'car', found: true });
  });
  it('handles upper and mixed case and extra words', () => {
    expect(parseLensText('1989 TOYOTA COROLLA SILVER Hot Wheels diecast 1:64')).toMatchObject({ colour: 'Silver', modelYear: '1989', make: 'Toyota', model: 'Corolla', line: 'Hot Wheels' });
  });
  it('no year: leaves the year empty and still fills the rest', () => {
    const g = parseLensText('red Ford Mustang');
    expect(g).toMatchObject({ colour: 'Red', modelYear: '', make: 'Ford', model: 'Mustang' });
  });
  it('two colours: the first wins and both are reported, with a note', () => {
    const g = parseLensText('red and white 1970 Ford Mustang');
    expect(g.colour).toBe('Red');
    expect(g.colours).toEqual(['Red', 'White']);
    expect(colourNote(g)).toMatch(/Two colours were named \(Red and White\)\. The first is used/);
    expect(colourNote(parseLensText('red Ford'))).toBe('');
  });
  it('grey and gray both read as Grey', () => expect(parseLensText('gray Audi A4').colour).toBe('Grey'));
  it('Mazda RX-7 keeps its dash and capitals, even in lowercase', () => {
    expect(parseLensText('black mazda rx-7 1993')).toMatchObject({ make: 'Mazda', model: 'RX-7', modelYear: '1993', colour: 'Black' });
  });
  it('Volkswagen Beetle', () => {
    expect(parseLensText('Volkswagen Beetle')).toMatchObject({ make: 'Volkswagen', model: 'Beetle', modelYear: '', colour: '' });
  });
  it('uses the longest make: Alfa Romeo, Mercedes-Benz, Land Rover', () => {
    expect(parseLensText('green 1972 Alfa Romeo Giulia')).toMatchObject({ make: 'Alfa Romeo', model: 'Giulia' });
    expect(parseLensText('mercedes-benz 300SL silver 1955')).toMatchObject({ make: 'Mercedes-Benz', model: '300SL', modelYear: '1955' });
    expect(parseLensText('Land Rover Defender')).toMatchObject({ make: 'Land Rover', model: 'Defender' });
  });
  it('maps aliases: Chevy and VW', () => {
    expect(parseLensText("yellow '55 chevy bel air").make).toBe('Chevrolet');
    expect(parseLensText('vw bus').make).toBe('Volkswagen');
  });
  it('a model number that is not a year stays in the model', () => {
    expect(parseLensText('white Porsche 911 GT3')).toMatchObject({ make: 'Porsche', model: '911 GT3', modelYear: '' });
  });
  it('rejects years outside 1950 to the current year', () => {
    expect(parseLensText('1949 Ford Coupe').modelYear).toBe('');
    expect(parseLensText('2090 Ford Coupe', 2026).modelYear).toBe('');
    expect(parseLensText('2026 Ford Mustang', 2026).modelYear).toBe('2026');
  });
  it('detects vehicle type words', () => {
    expect(parseLensText('blue 1995 Ford F-150 pickup truck').vehicleType).toBe('truck');
    expect(parseLensText('white Ford Transit van').vehicleType).toBe('van');
  });
  it('does not match a make inside another word', () => {
    expect(parseLensText('Fiatuno').make).toBe('');
    expect(parseLensText('Minivan').make).toBe('');
  });
  it('empty or unrecognised text finds nothing and invents nothing', () => {
    expect(parseLensText('')).toMatchObject({ found: false, model: '', make: '' });
    expect(parseLensText('   ').found).toBe(false);
    expect(describeGuess(parseLensText(''))).toBe('Nothing recognised');
    expect(describeGuess(parseLensText('silver 1989 Toyota Corolla'))).toBe('Colour Silver, Year 1989, Make Toyota, Model Corolla');
  });
});
