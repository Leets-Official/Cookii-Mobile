Pod::Spec.new do |s|
  s.name = 'CookiiVideo'
  s.version = '1.0.0'
  s.summary = 'Export Cookii camera recordings to MP4'
  s.author = 'Cookii'
  s.homepage = 'https://expo.dev'
  s.license = 'MIT'
  s.source = { :path => '.' }
  s.platform = :ios, '16.4'
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '*.swift'
end
