import Observation
import StoreKit

@MainActor
@Observable
final class AdFreeStore {
    enum State {
        case loading
        case ready
        case unavailable
        case buying
        case pending
        case failed
    }

    private(set) var isAdFree: Bool
    private(set) var state = State.loading
    private(set) var product: Product?
    private let identifier: String
    private let isAlwaysOwned: Bool

    init(product identifier: String, isAlwaysOwned: Bool = false) {
        self.identifier = identifier
        self.isAlwaysOwned = isAlwaysOwned
        isAdFree = isAlwaysOwned
    }

    var price: String? { product?.displayPrice }

    func start() async {
        await checkOwnership()
        await loadProduct()
        for await result in Transaction.updates {
            guard case .verified(let transaction) = result else { continue }
            await transaction.finish()
            await checkOwnership()
        }
    }

    func loadProduct() async {
        state = .loading
        product = try? await Product.products(for: [identifier]).first
        state = product == nil ? .unavailable : .ready
    }

    func buy() async {
        guard let product else { return }
        state = .buying
        do {
            switch try await product.purchase() {
            case .success(.verified(let transaction)):
                await transaction.finish()
                await checkOwnership()
                state = .ready
            case .pending: state = .pending
            case .success(.unverified): state = .failed
            case .userCancelled: state = .ready
            @unknown default: state = .ready
            }
        } catch {
            state = .failed
        }
    }

    func restore() async {
        try? await AppStore.sync()
        await checkOwnership()
    }

    private func checkOwnership() async {
        var owns = isAlwaysOwned
        for await result in Transaction.currentEntitlements {
            guard case .verified(let transaction) = result, transaction.productID == identifier else { continue }
            owns = owns || transaction.revocationDate == nil
        }
        isAdFree = owns
    }
}
