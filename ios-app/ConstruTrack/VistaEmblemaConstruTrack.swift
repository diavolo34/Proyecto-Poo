import UIKit

final class VistaEmblemaConstruTrack: UIView {
    override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = .clear
        isOpaque = false
    }

    required init?(coder: NSCoder) {
        super.init(coder: coder)
        backgroundColor = .clear
        isOpaque = false
    }

    override func draw(_ rect: CGRect) {
        let w = bounds.width
        let h = bounds.height
        guard w > 0, h > 0 else { return }

        let marino = UIColor(red: 30.0 / 255.0, green: 78.0 / 255.0, blue: 121.0 / 255.0, alpha: 1.0)
        let naranja = UIColor(red: 224.0 / 255.0, green: 122.0 / 255.0, blue: 31.0 / 255.0, alpha: 1.0)

        let fondo = UIBezierPath(roundedRect: bounds, cornerRadius: w * 0.22)
        marino.setFill()
        fondo.fill()

        let casa = UIBezierPath()
        casa.move(to: CGPoint(x: w * 0.25, y: h * 0.72))
        casa.addLine(to: CGPoint(x: w * 0.25, y: h * 0.41))
        casa.addLine(to: CGPoint(x: w * 0.50, y: h * 0.25))
        casa.addLine(to: CGPoint(x: w * 0.75, y: h * 0.41))
        casa.addLine(to: CGPoint(x: w * 0.75, y: h * 0.72))
        casa.addLine(to: CGPoint(x: w * 0.59, y: h * 0.72))
        casa.addLine(to: CGPoint(x: w * 0.59, y: h * 0.53))
        casa.addLine(to: CGPoint(x: w * 0.41, y: h * 0.53))
        casa.addLine(to: CGPoint(x: w * 0.41, y: h * 0.72))
        casa.close()
        UIColor.white.setFill()
        casa.fill()

        let torreRect = CGRect(
            x: w * 0.65,
            y: h * 0.19,
            width: w * 0.10,
            height: h * 0.22
        )
        let torre = UIBezierPath(roundedRect: torreRect, cornerRadius: w * 0.03)
        naranja.setFill()
        torre.fill()
    }
}
