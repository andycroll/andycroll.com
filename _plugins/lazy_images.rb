require "nokogiri"

Jekyll::Hooks.register [:pages, :documents], :post_render do |doc|
  next unless doc.output_ext == ".html"

  # Use regex to add loading="lazy" to img tags that don't have it
  # This preserves the original document structure unlike Nokogiri parsing
  doc.output = doc.output.gsub(/<img\s[^>]*>/i) do |tag|
    if tag =~ /loading=|data-no-lazy|src=["'][^"']*\.svg/i
      tag
    else
      tag.sub(/<img\s+/i, '<img loading="lazy" ')
    end
  end
end
