import { Link } from 'react-router'

const About = () => {
    return (
        <main className="about-page w-full">
            <section className="about-hero grid items-center" aria-labelledby="about-title">
                <div className="about-hero__copy">
                    <p className="about-eyebrow">ABOUT CARTIFY</p>
                    <h1 id="about-title">Shopping made simple, thoughtful, and delightful.</h1>
                    <p className="about-hero__lead">
                        Cartify brings everyday essentials and standout finds together in one
                        easy-to-browse destination, with a smoother path from discovery to checkout.
                    </p>
                    <Link className="about-hero__link" to="/usersportal/products">
                        Explore the collection
                        <span aria-hidden="true">→</span>
                    </Link>
                </div>

                <div className="about-hero__visual" aria-hidden="true">
                    <div className="about-hero__orb about-hero__orb--one"></div>
                    <div className="about-hero__orb about-hero__orb--two"></div>
                    <div className="about-hero__bag">
                        <div className="about-hero__bag-handle"></div>
                        <span>C</span>
                    </div>
                    <div className="about-hero__tag">
                        <span>Curated</span>
                        <strong>For you</strong>
                    </div>
                </div>
            </section>

            <section className="about-story" aria-labelledby="story-title">
                <div className="about-story__heading">
                    <p className="about-eyebrow">OUR STORY</p>
                    <h2 id="story-title">Built around better shopping</h2>
                </div>
                <div className="about-story__content">
                    <p>
                        We created Cartify to make online shopping feel less complicated.
                        Every detail is designed to help customers quickly find what they need,
                        understand what they are buying, and enjoy the experience along the way.
                    </p>
                    <p>
                        From a clear catalog to a secure, streamlined journey, our focus stays
                        the same: useful choices, easy browsing, and service that puts people first.
                    </p>
                </div>
            </section>

            <section className="about-values" aria-labelledby="values-title">
                <div className="about-section-heading">
                    <p className="about-eyebrow">WHAT GUIDES US</p>
                    <h2 id="values-title">The Cartify promise</h2>
                </div>

                <div className="about-values__grid">
                    <article className="about-value-card">
                        <div className="about-value-card__icon" aria-hidden="true">
                            <span>01</span>
                        </div>
                        <h3>Thoughtful selection</h3>
                        <p>We keep the collection useful, relevant, and easy to explore.</p>
                    </article>

                    <article className="about-value-card">
                        <div className="about-value-card__icon" aria-hidden="true">
                            <span>02</span>
                        </div>
                        <h3>Clear experience</h3>
                        <p>Simple navigation and honest product details help every choice feel easy.</p>
                    </article>

                    <article className="about-value-card">
                        <div className="about-value-card__icon" aria-hidden="true">
                            <span>03</span>
                        </div>
                        <h3>Customer first</h3>
                        <p>Every improvement begins with a better, more comfortable shopping experience.</p>
                    </article>
                </div>
            </section>

            <section className="about-cta" aria-labelledby="cta-title">
                <div>
                    <p className="about-eyebrow">DISCOVER SOMETHING NEW</p>
                    <h2 id="cta-title">Find your next favorite</h2>
                </div>
                <Link className="about-cta__link" to="/usersportal/products">
                    Shop Cartify
                    <span aria-hidden="true">→</span>
                </Link>
            </section>
        </main>
    )
}

export default About
