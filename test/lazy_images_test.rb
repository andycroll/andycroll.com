require "minitest/autorun"
require "jekyll"
require_relative "../_plugins/lazy_images"

class LazyImagesTest < Minitest::Test
  Page = Struct.new(:output, :output_ext)

  def render(html)
    page = Page.new(html, ".html")
    Jekyll::Hooks.trigger(:pages, :post_render, page)
    page.output
  end

  def test_lazy_loads_raster_images
    assert_equal '<img loading="lazy" src="/images/a.jpg" alt="A">', render('<img src="/images/a.jpg" alt="A">')
  end

  def test_leaves_svg_images_alone
    html = '<img src="/images/now.svg" alt="Now">'

    assert_equal html, render(html)
  end

  def test_leaves_svg_images_alone_when_src_is_on_its_own_line
    html = %(<img\n  src="/images/now.svg"\n  alt="Now"\n>)

    assert_equal html, render(html)
  end

  def test_keeps_an_existing_loading_attribute
    html = '<img loading="eager" src="/images/a.jpg" alt="A">'

    assert_equal html, render(html)
  end

  def test_skips_images_marked_no_lazy
    html = '<img src="/images/a.jpg" alt="A" data-no-lazy>'

    assert_equal html, render(html)
  end

  def test_ignores_non_html_output
    page = Page.new('<img src="/images/a.jpg">', ".xml")
    Jekyll::Hooks.trigger(:pages, :post_render, page)

    assert_equal '<img src="/images/a.jpg">', page.output
  end
end
