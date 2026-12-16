export function formatUnit(unit: string): string {
    switch (unit) {
        case 'Stück':
        case 'Piece':
        case 'number':
            return 'pcs'

        case 'Liter':
        case 'l':
            return 'L'

        case 'kg':
            return 'kg'

        case 'g':
            return 'g'

        case 'ml':
            return 'ml'

        default:
            return unit
    }
}
