# Opt in to ActiveSupport's timezone-preserving behavior used by current Jekyll releases.
require "active_support"

if ActiveSupport.respond_to?(:to_time_preserves_timezone=)
  ActiveSupport.to_time_preserves_timezone = true
end
