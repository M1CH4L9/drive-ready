Pod::Spec.new do |s|
  s.name = 'DrivePacks'
  s.version = '1.0.1'
  s.summary = 'Drive Ready offline media and progress backups'
  s.author = 'Drive Ready'
  s.homepage = 'https://github.com/M1CH4L9/drive-ready'
  s.source = { :git => s.homepage + '.git' }
  s.license = { :type => 'Proprietary' }
  s.platform = :ios, '15.1'
  s.swift_version = '5.9'
  s.static_framework = true
  s.source_files = '*.swift'
  s.resources = 'starter.zip'
  s.dependency 'ExpoModulesCore'
  s.dependency 'ZIPFoundation', '0.9.19'
end
